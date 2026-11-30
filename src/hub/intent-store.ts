/**
 * IntentDoc store — circulating task intent objects (semantic waist, local).
 */

import * as fs from 'fs';
import * as path from 'path';
import type { HuiNetPaths } from '../paths';

export type IntentStatus = 'open' | 'routed' | 'closed';

/** Bump when IntentDoc fields / semantics change in a breaking way. */
export const INTENT_SCHEMA_VERSION = 1 as const;

export interface IntentDoc {
  schemaVersion: typeof INTENT_SCHEMA_VERSION;
  id: string;
  goal: string;
  constraints: string[];
  successCriteria: string[];
  /** Capability tags required of candidates (e.g. code, mcp, ide). */
  capabilities: string[];
  project?: string;
  from?: string;
  status: IntentStatus;
  createdAt: number;
  updatedAt: number;
}

export const INTENT_SCHEMA = {
  schemaVersion: INTENT_SCHEMA_VERSION,
  description:
    'Circulating task intent on the HuiNet local Agent Network (semantic waist)',
  required: ['goal'],
  properties: {
    goal: { type: 'string', description: 'What should be achieved' },
    constraints: { type: 'array', items: { type: 'string' } },
    successCriteria: { type: 'array', items: { type: 'string' } },
    capabilities: {
      type: 'array',
      items: { type: 'string' },
      description: 'Required capability tags for resolve()',
    },
    project: { type: 'string' },
    from: { type: 'string' },
  },
} as const;

interface IntentState {
  intents: IntentDoc[];
}

const MAX = 200;

function filePath(paths: HuiNetPaths): string {
  return path.join(paths.root, 'intents.json');
}

function load(paths: HuiNetPaths): IntentState {
  try {
    const raw = fs.readFileSync(filePath(paths), 'utf-8');
    const parsed = JSON.parse(raw) as IntentState;
    if (Array.isArray(parsed.intents)) return parsed;
  } catch {
    // ignore
  }
  return { intents: [] };
}

function save(state: IntentState, paths: HuiNetPaths): void {
  fs.mkdirSync(paths.root, { recursive: true });
  fs.writeFileSync(filePath(paths), JSON.stringify(state, null, 2), 'utf-8');
}

function newId(): string {
  return `intent-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export class IntentStore {
  constructor(private paths: HuiNetPaths) {}

  list(options?: { status?: IntentStatus; limit?: number }): IntentDoc[] {
    const limit = options?.limit ?? 50;
    let items = load(this.paths).intents;
    if (options?.status) {
      items = items.filter((i) => i.status === options.status);
    }
    return items.slice(0, limit);
  }

  get(id: string): IntentDoc | undefined {
    return load(this.paths).intents.find((i) => i.id === id);
  }

  create(input: {
    goal: string;
    constraints?: string[];
    successCriteria?: string[];
    capabilities?: string[];
    project?: string;
    from?: string;
  }): IntentDoc {
    const goal = String(input.goal || '').trim();
    if (!goal) throw new Error('goal required');
    const now = Date.now();
    const doc: IntentDoc = {
      schemaVersion: INTENT_SCHEMA_VERSION,
      id: newId(),
      goal,
      constraints: (input.constraints || []).map(String).filter(Boolean),
      successCriteria: (input.successCriteria || []).map(String).filter(Boolean),
      capabilities: (input.capabilities || []).map(String).filter(Boolean),
      project: input.project || undefined,
      from: input.from || undefined,
      status: 'open',
      createdAt: now,
      updatedAt: now,
    };
    const state = load(this.paths);
    state.intents.unshift(doc);
    if (state.intents.length > MAX) state.intents.length = MAX;
    save(state, this.paths);
    return doc;
  }

  updateStatus(id: string, status: IntentStatus): IntentDoc | undefined {
    const state = load(this.paths);
    const doc = state.intents.find((i) => i.id === id);
    if (!doc) return undefined;
    doc.status = status;
    doc.updatedAt = Date.now();
    if (!doc.schemaVersion) doc.schemaVersion = INTENT_SCHEMA_VERSION;
    save(state, this.paths);
    return doc;
  }

  /** Import IntentDocs from plain objects or JSONL-parsed rows. */
  importMany(
    rows: Array<Partial<IntentDoc> & { goal?: string }>
  ): { imported: IntentDoc[]; skipped: number } {
    const imported: IntentDoc[] = [];
    let skipped = 0;
    for (const row of rows) {
      const goal = String(row.goal || '').trim();
      if (!goal) {
        skipped += 1;
        continue;
      }
      imported.push(
        this.create({
          goal,
          constraints: row.constraints,
          successCriteria: row.successCriteria,
          capabilities: row.capabilities,
          project: row.project,
          from: row.from || 'import',
        })
      );
    }
    return { imported, skipped };
  }
}

export function createIntentStore(paths: HuiNetPaths): IntentStore {
  return new IntentStore(paths);
}
