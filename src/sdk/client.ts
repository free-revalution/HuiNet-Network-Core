/**
 * Embeddable HuiNet HTTP client — call the local hub from any Node project.
 */

import {
  DEFAULT_HTTP_PORT,
  type HubConfig,
} from '../paths';
import type { PresenceRecord, LeaseRecord } from '../hub/presence';
import type { LedgerEvent, LedgerKind } from '../hub/activity-ledger';
import type { DeliverInput, DeliverOutcome } from '../hub/deliver';
import type { A2aTask } from '../protocol/a2a-shapes';
import { taskFromDeliver } from '../protocol/a2a-shapes';

export interface HuiNetClientOptions {
  /** e.g. http://127.0.0.1:19527 */
  baseUrl?: string;
  token?: string;
  fetchImpl?: typeof fetch;
}

async function httpJson<T>(
  baseUrl: string,
  path: string,
  init?: RequestInit & { token?: string },
  fetchImpl: typeof fetch = fetch
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(init?.headers as Record<string, string>),
  };
  if (init?.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (init?.token) headers['Authorization'] = `Bearer ${init.token}`;
  const res = await fetchImpl(`${baseUrl}${path}`, { ...init, headers });
  const text = await res.text();
  let body: unknown = {};
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    body = { raw: text };
  }
  if (!res.ok) {
    const err = body as { error?: string };
    throw new Error(err.error || `HTTP ${res.status} ${path}`);
  }
  return body as T;
}

export class HuiNetClient {
  readonly baseUrl: string;
  private token?: string;
  private fetchImpl: typeof fetch;

  constructor(options: HuiNetClientOptions = {}) {
    this.baseUrl = (options.baseUrl || `http://127.0.0.1:${DEFAULT_HTTP_PORT}`).replace(
      /\/$/,
      ''
    );
    this.token = options.token;
    this.fetchImpl = options.fetchImpl || fetch;
  }

  async health(): Promise<{ ok: boolean } & Record<string, unknown>> {
    return httpJson(this.baseUrl, '/api/health', undefined, this.fetchImpl);
  }

  /** Register presence on the local fabric. */
  async register(input: {
    agentId: string;
    harness?: string;
    projectPath?: string;
    sessionId?: string;
    skills?: string[];
    state?: 'idle' | 'busy' | 'offline';
    meta?: Record<string, unknown>;
  }): Promise<PresenceRecord> {
    return httpJson(
      this.baseUrl,
      '/api/v1/register',
      { method: 'POST', body: JSON.stringify(input), token: this.token },
      this.fetchImpl
    );
  }

  async heartbeat(
    agentId: string,
    patch?: { state?: 'idle' | 'busy' | 'offline'; projectPath?: string }
  ): Promise<PresenceRecord> {
    return httpJson(
      this.baseUrl,
      '/api/v1/heartbeat',
      {
        method: 'POST',
        body: JSON.stringify({ agentId, ...patch }),
        token: this.token,
      },
      this.fetchImpl
    );
  }

  async resolve(query: {
    capability?: string;
    capabilities?: string;
    project?: string;
    all?: boolean;
  }): Promise<{ hits: unknown[] }> {
    const q = new URLSearchParams();
    if (query.capability) q.set('capability', query.capability);
    if (query.capabilities) q.set('capabilities', query.capabilities);
    if (query.project) q.set('project', query.project);
    if (query.all) q.set('open', '0');
    return httpJson(
      this.baseUrl,
      `/api/resolve?${q.toString()}`,
      { token: this.token },
      this.fetchImpl
    );
  }

  /**
   * Deliver a message (and optional structured wake fields).
   * Returns hub deliver outcome plus an A2A-shaped task dual-write.
   */
  async deliver(
    input: DeliverInput & {
      changed?: string[];
      verified?: string[];
      risk?: string[];
      next?: string[];
      allowBusy?: boolean;
      projectPath?: string;
    }
  ): Promise<DeliverOutcome & { a2aTask?: A2aTask }> {
    const outcome = await httpJson<DeliverOutcome & { a2aTask?: A2aTask }>(
      this.baseUrl,
      '/api/deliver',
      { method: 'POST', body: JSON.stringify(input), token: this.token },
      this.fetchImpl
    );
    if ('ok' in outcome && outcome.ok && !outcome.a2aTask) {
      const msg = outcome.messages?.[0];
      outcome.a2aTask = taskFromDeliver({
        id: msg?.id || `task-${Date.now()}`,
        text: String(input.text || ''),
        from: input.from || 'sdk',
        to: input.to || [],
        contextId: input.intentId,
      });
    }
    return outcome;
  }

  async acquireLease(input: {
    agentId: string;
    projectPath: string;
    ttlMs?: number;
    reason?: string;
    force?: boolean;
  }): Promise<{ ok: true; lease: LeaseRecord } | { ok: false; error: string }> {
    return httpJson(
      this.baseUrl,
      '/api/v1/lease',
      { method: 'POST', body: JSON.stringify(input), token: this.token },
      this.fetchImpl
    );
  }

  async releaseLease(input: {
    agentId: string;
    projectPath?: string;
    leaseId?: string;
  }): Promise<{ ok: boolean }> {
    return httpJson(
      this.baseUrl,
      '/api/v1/lease/release',
      { method: 'POST', body: JSON.stringify(input), token: this.token },
      this.fetchImpl
    );
  }

  async presence(): Promise<{ agents: PresenceRecord[]; leases: LeaseRecord[] }> {
    return httpJson(this.baseUrl, '/api/v1/presence', { token: this.token }, this.fetchImpl);
  }

  async ledger(options?: {
    limit?: number;
    kind?: LedgerKind;
    agentId?: string;
  }): Promise<{ events: LedgerEvent[] }> {
    const q = new URLSearchParams();
    if (options?.limit) q.set('limit', String(options.limit));
    if (options?.kind) q.set('kind', options.kind);
    if (options?.agentId) q.set('agentId', options.agentId);
    const qs = q.toString();
    return httpJson(
      this.baseUrl,
      `/api/v1/ledger${qs ? `?${qs}` : ''}`,
      { token: this.token },
      this.fetchImpl
    );
  }

  /**
   * Lightweight poll subscribe — returns recent ledger events since `since`.
   * (WS push remains available via hub :19528; this is for embedders without WS.)
   */
  async subscribe(since = 0, limit = 50): Promise<{ events: LedgerEvent[]; serverTime: number }> {
    const data = await this.ledger({ limit });
    return {
      events: data.events.filter((e) => e.at > since),
      serverTime: Date.now(),
    };
  }

  /** Optional off-box forward via hub egress proxy. */
  async egress(input: {
    baseUrl: string;
    to: string | string[];
    text: string;
    from?: string;
    intentId?: string;
    deliverPath?: string;
    token?: string;
    changed?: string[];
    verified?: string[];
    risk?: string[];
    next?: string[];
  }): Promise<{ ok: boolean; status: number; a2aTask?: A2aTask; error?: string }> {
    return httpJson(
      this.baseUrl,
      '/api/v1/egress',
      { method: 'POST', body: JSON.stringify(input), token: this.token },
      this.fetchImpl
    );
  }
}

export function createHuiNetClient(options?: HuiNetClientOptions): HuiNetClient {
  return new HuiNetClient(options);
}

export type { HubConfig, PresenceRecord, LeaseRecord, LedgerEvent, DeliverInput };
