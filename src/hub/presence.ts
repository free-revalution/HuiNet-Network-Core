/**
 * Presence + worktree lease — single-writer gate for a project path.
 */

import * as fs from 'fs';
import * as path from 'path';
import type { HuiNetPaths } from '../paths';

export type AgentBusyState = 'idle' | 'busy' | 'offline';

export interface PresenceRecord {
  agentId: string;
  harness?: string;
  projectPath?: string;
  sessionId?: string;
  skills?: string[];
  state: AgentBusyState;
  lastHeartbeatAt: number;
  registeredAt: number;
  meta?: Record<string, unknown>;
}

export interface LeaseRecord {
  leaseId: string;
  agentId: string;
  projectPath: string;
  acquiredAt: number;
  expiresAt: number;
  reason?: string;
}

interface PresenceState {
  agents: Record<string, PresenceRecord>;
  leases: Record<string, LeaseRecord>; // keyed by normalized projectPath
}

const DEFAULT_LEASE_MS = 15 * 60 * 1000;
const HEARTBEAT_STALE_MS = 2 * 60 * 1000;

function storePath(paths: HuiNetPaths): string {
  return path.join(paths.root, 'presence.json');
}

function normProject(p: string): string {
  return path.resolve(p);
}

function load(paths: HuiNetPaths): PresenceState {
  try {
    const raw = fs.readFileSync(storePath(paths), 'utf-8');
    const parsed = JSON.parse(raw) as PresenceState;
    return {
      agents: parsed.agents || {},
      leases: parsed.leases || {},
    };
  } catch {
    return { agents: {}, leases: {} };
  }
}

function save(paths: HuiNetPaths, state: PresenceState): void {
  fs.mkdirSync(paths.root, { recursive: true });
  fs.writeFileSync(storePath(paths), JSON.stringify(state, null, 2), 'utf-8');
}

export class PresenceStore {
  constructor(private paths: HuiNetPaths) {}

  register(input: {
    agentId: string;
    harness?: string;
    projectPath?: string;
    sessionId?: string;
    skills?: string[];
    state?: AgentBusyState;
    meta?: Record<string, unknown>;
  }): PresenceRecord {
    const state = load(this.paths);
    const now = Date.now();
    const prev = state.agents[input.agentId];
    const rec: PresenceRecord = {
      agentId: input.agentId,
      harness: input.harness ?? prev?.harness,
      projectPath: input.projectPath ?? prev?.projectPath,
      sessionId: input.sessionId ?? prev?.sessionId,
      skills: input.skills ?? prev?.skills,
      state: input.state || 'idle',
      lastHeartbeatAt: now,
      registeredAt: prev?.registeredAt || now,
      meta: { ...(prev?.meta || {}), ...(input.meta || {}) },
    };
    state.agents[input.agentId] = rec;
    save(this.paths, state);
    return rec;
  }

  heartbeat(
    agentId: string,
    patch?: { state?: AgentBusyState; projectPath?: string }
  ): PresenceRecord | null {
    const state = load(this.paths);
    const prev = state.agents[agentId];
    if (!prev) return null;
    prev.lastHeartbeatAt = Date.now();
    if (patch?.state) prev.state = patch.state;
    if (patch?.projectPath) prev.projectPath = patch.projectPath;
    state.agents[agentId] = prev;
    save(this.paths, state);
    return prev;
  }

  list(options?: { aliveOnly?: boolean }): PresenceRecord[] {
    const state = load(this.paths);
    const now = Date.now();
    return Object.values(state.agents)
      .map((a) => {
        if (now - a.lastHeartbeatAt > HEARTBEAT_STALE_MS && a.state !== 'offline') {
          return { ...a, state: 'offline' as AgentBusyState };
        }
        return a;
      })
      .filter((a) => (options?.aliveOnly ? a.state !== 'offline' : true));
  }

  get(agentId: string): PresenceRecord | undefined {
    return this.list().find((a) => a.agentId === agentId);
  }

  acquireLease(input: {
    agentId: string;
    projectPath: string;
    ttlMs?: number;
    reason?: string;
    force?: boolean;
  }):
    | { ok: true; lease: LeaseRecord }
    | { ok: false; error: string; holder?: LeaseRecord } {
    const state = load(this.paths);
    const key = normProject(input.projectPath);
    const now = Date.now();
    this.purgeExpired(state, now);

    const existing = state.leases[key];
    if (existing && existing.expiresAt > now && existing.agentId !== input.agentId) {
      if (!input.force) {
        return {
          ok: false,
          error: `worktree leased by ${existing.agentId} until ${new Date(existing.expiresAt).toISOString()}`,
          holder: existing,
        };
      }
    }

    const lease: LeaseRecord = {
      leaseId: `lease-${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      agentId: input.agentId,
      projectPath: key,
      acquiredAt: now,
      expiresAt: now + (input.ttlMs || DEFAULT_LEASE_MS),
      reason: input.reason,
    };
    state.leases[key] = lease;
    // Mark agent busy when it holds a lease
    if (state.agents[input.agentId]) {
      state.agents[input.agentId].state = 'busy';
      state.agents[input.agentId].projectPath = key;
      state.agents[input.agentId].lastHeartbeatAt = now;
    }
    save(this.paths, state);
    return { ok: true, lease };
  }

  releaseLease(input: {
    agentId: string;
    projectPath?: string;
    leaseId?: string;
  }): { ok: boolean; released?: LeaseRecord } {
    const state = load(this.paths);
    let released: LeaseRecord | undefined;
    for (const [key, lease] of Object.entries(state.leases)) {
      if (input.leaseId && lease.leaseId !== input.leaseId) continue;
      if (input.projectPath && key !== normProject(input.projectPath)) continue;
      if (lease.agentId !== input.agentId) continue;
      released = lease;
      delete state.leases[key];
    }
    if (state.agents[input.agentId]) {
      state.agents[input.agentId].state = 'idle';
      state.agents[input.agentId].lastHeartbeatAt = Date.now();
    }
    save(this.paths, state);
    return { ok: Boolean(released), released };
  }

  /** True if deliver to agentId should be blocked (busy + optional project lease conflict). */
  shouldBlockDeliver(
    agentId: string,
    options?: { projectPath?: string; allowBusy?: boolean }
  ): { block: boolean; reason?: string } {
    if (options?.allowBusy) return { block: false };
    const agent = this.get(agentId);
    if (agent?.state === 'busy') {
      return { block: true, reason: `${agentId} is busy` };
    }
    if (options?.projectPath) {
      const state = load(this.paths);
      this.purgeExpired(state, Date.now());
      const lease = state.leases[normProject(options.projectPath)];
      if (lease && lease.agentId !== agentId && lease.expiresAt > Date.now()) {
        return {
          block: true,
          reason: `project leased by ${lease.agentId}`,
        };
      }
    }
    return { block: false };
  }

  listLeases(): LeaseRecord[] {
    const state = load(this.paths);
    this.purgeExpired(state, Date.now());
    save(this.paths, state);
    return Object.values(state.leases);
  }

  private purgeExpired(state: PresenceState, now: number): void {
    for (const [key, lease] of Object.entries(state.leases)) {
      if (lease.expiresAt <= now) delete state.leases[key];
    }
  }
}

export function createPresenceStore(paths: HuiNetPaths): PresenceStore {
  return new PresenceStore(paths);
}
