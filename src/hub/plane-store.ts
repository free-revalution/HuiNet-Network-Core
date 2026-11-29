/**
 * Shared Plane — protocol-visible group cognition traces (local ASCP-lite).
 */

import * as fs from 'fs';
import * as path from 'path';
import type { HuiNetPaths } from '../paths';

export type PlaneKind = 'claim' | 'evidence' | 'decision' | 'critique';

export interface PlaneEntry {
  id: string;
  kind: PlaneKind;
  text: string;
  intentId?: string;
  agentId?: string;
  project?: string;
  createdAt: number;
}

interface PlaneState {
  entries: PlaneEntry[];
}

const MAX = 400;

function filePath(paths: HuiNetPaths): string {
  return path.join(paths.root, 'plane.json');
}

function load(paths: HuiNetPaths): PlaneState {
  try {
    const raw = fs.readFileSync(filePath(paths), 'utf-8');
    const parsed = JSON.parse(raw) as PlaneState;
    if (Array.isArray(parsed.entries)) return parsed;
  } catch {
    // ignore
  }
  return { entries: [] };
}

function save(state: PlaneState, paths: HuiNetPaths): void {
  fs.mkdirSync(paths.root, { recursive: true });
  fs.writeFileSync(filePath(paths), JSON.stringify(state, null, 2), 'utf-8');
}

function newId(): string {
  return `plane-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export class PlaneStore {
  constructor(private paths: HuiNetPaths) {}

  list(options?: {
    kind?: PlaneKind;
    intentId?: string;
    project?: string;
    limit?: number;
  }): PlaneEntry[] {
    const limit = options?.limit ?? 80;
    let items = load(this.paths).entries;
    if (options?.kind) items = items.filter((e) => e.kind === options.kind);
    if (options?.intentId) {
      items = items.filter((e) => e.intentId === options.intentId);
    }
    if (options?.project) {
      items = items.filter((e) => e.project === options.project);
    }
    return items.slice(0, limit);
  }

  post(input: {
    kind: PlaneKind;
    text: string;
    intentId?: string;
    agentId?: string;
    project?: string;
  }): PlaneEntry {
    const text = String(input.text || '').trim();
    if (!text) throw new Error('text required');
    const kind = input.kind;
    if (!['claim', 'evidence', 'decision', 'critique'].includes(kind)) {
      throw new Error('kind must be claim|evidence|decision|critique');
    }
    const entry: PlaneEntry = {
      id: newId(),
      kind,
      text: text.slice(0, 8000),
      intentId: input.intentId || undefined,
      agentId: input.agentId || undefined,
      project: input.project || undefined,
      createdAt: Date.now(),
    };
    const state = load(this.paths);
    state.entries.unshift(entry);
    if (state.entries.length > MAX) state.entries.length = MAX;
    save(state, this.paths);
    return entry;
  }
}

export function createPlaneStore(paths: HuiNetPaths): PlaneStore {
  return new PlaneStore(paths);
}
