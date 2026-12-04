/**
 * Append-only activity ledger — task handoffs, outcomes, failures (not chat dumps).
 */

import * as fs from 'fs';
import * as path from 'path';
import type { HuiNetPaths } from '../paths';

export type LedgerKind =
  | 'deliver'
  | 'lease_acquire'
  | 'lease_release'
  | 'register'
  | 'outcome'
  | 'failure'
  | 'wake';

export interface LedgerEvent {
  id: string;
  at: number;
  kind: LedgerKind;
  from?: string;
  to?: string | string[];
  agentId?: string;
  projectPath?: string;
  taskId?: string;
  intentId?: string;
  trafficEventId?: string;
  files?: string[];
  summary?: string;
  error?: string;
  meta?: Record<string, unknown>;
}

function ledgerPath(paths: HuiNetPaths): string {
  return path.join(paths.root, 'ledger.jsonl');
}

export class ActivityLedger {
  constructor(private paths: HuiNetPaths) {}

  append(
    event: Omit<LedgerEvent, 'id' | 'at'> & { id?: string; at?: number }
  ): LedgerEvent {
    const full: LedgerEvent = {
      id:
        event.id ||
        `led-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      at: event.at || Date.now(),
      kind: event.kind,
      from: event.from,
      to: event.to,
      agentId: event.agentId,
      projectPath: event.projectPath,
      taskId: event.taskId,
      intentId: event.intentId,
      trafficEventId: event.trafficEventId,
      files: event.files,
      summary: event.summary,
      error: event.error,
      meta: event.meta,
    };
    fs.mkdirSync(this.paths.root, { recursive: true });
    fs.appendFileSync(ledgerPath(this.paths), JSON.stringify(full) + '\n', 'utf-8');
    return full;
  }

  list(options?: {
    limit?: number;
    kind?: LedgerKind;
    agentId?: string;
  }): LedgerEvent[] {
    const limit = options?.limit ?? 100;
    let lines: string[] = [];
    try {
      lines = fs.readFileSync(ledgerPath(this.paths), 'utf-8').split('\n').filter(Boolean);
    } catch {
      return [];
    }
    const events: LedgerEvent[] = [];
    for (let i = lines.length - 1; i >= 0 && events.length < limit; i--) {
      try {
        const ev = JSON.parse(lines[i]) as LedgerEvent;
        if (options?.kind && ev.kind !== options.kind) continue;
        if (
          options?.agentId &&
          ev.agentId !== options.agentId &&
          ev.from !== options.agentId &&
          !(Array.isArray(ev.to) ? ev.to.includes(options.agentId) : ev.to === options.agentId)
        ) {
          continue;
        }
        events.push(ev);
      } catch {
        // skip bad line
      }
    }
    return events.reverse();
  }

  exportJsonl(limit = 500): string {
    return this.list({ limit })
      .map((e) => JSON.stringify(e))
      .join('\n');
  }
}

export function createActivityLedger(paths: HuiNetPaths): ActivityLedger {
  return new ActivityLedger(paths);
}
