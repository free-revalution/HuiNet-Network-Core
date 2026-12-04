/**
 * Unified network deliver — bus publish + fanout traffic + last-mile paths.
 * Shared by HTTP /api/deliver, MCP, and CLI.
 */

import type { HuiNetPaths } from '../paths';
import { taskFromDeliver, type A2aTask } from '../protocol/a2a-shapes';
import type { BusMessage, MessageBus } from './bus';
import type { IntentStore } from './intent-store';
import { lastmileDirFor } from './lastmile';
import type { PresenceStore } from './presence';
import type { ActivityLedger } from './activity-ledger';
import type { TrafficLedger } from './traffic';

export interface DeliverInput {
  to?: string | string[];
  from?: string;
  text?: string;
  intentId?: string;
  type?: string;
  payload?: Record<string, unknown>;
  /** Structured WAKE fields */
  changed?: string[];
  verified?: string[];
  risk?: string[];
  next?: string[];
  /** Skip busy/lease gate */
  allowBusy?: boolean;
  /** Project path for lease conflict checks */
  projectPath?: string;
}

export interface DeliverResult {
  ok: true;
  delivered: number;
  peers: string[];
  messages: BusMessage[];
  topology: 'unicast' | 'fanout' | 'broadcast';
  trafficEventId?: string;
  a2aTask?: A2aTask;
  blocked?: Array<{ agentId: string; reason: string }>;
  lastMile: Array<{
    agentId: string;
    hubInbox: string;
    wakeFile: string;
  }>;
}

export type DeliverOutcome = DeliverResult | { error: string };

export function normalizeDeliverTargets(
  to: string | string[] | undefined
): string[] {
  if (Array.isArray(to)) return to.filter(Boolean);
  if (typeof to === 'string' && to.trim()) {
    if (to.includes(',')) {
      return to
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return [to];
  }
  return [];
}

export function deliverNetwork(
  deps: {
    paths: HuiNetPaths;
    bus: MessageBus;
    traffic: TrafficLedger;
    intents: IntentStore;
    presence?: PresenceStore;
    ledger?: ActivityLedger;
  },
  body: DeliverInput
): DeliverOutcome {
  const text = String(body.text || '').trim();
  const targets = normalizeDeliverTargets(body.to);
  if (!targets.length || (!text && !body.payload)) {
    return { error: 'to and text|payload required' };
  }

  if (body.intentId) {
    deps.intents.updateStatus(body.intentId, 'routed');
  }

  const from = body.from || 'ui';
  const blocked: Array<{ agentId: string; reason: string }> = [];
  const allowed = targets.filter((id) => {
    if (id === '*') return true;
    if (!deps.presence) return true;
    const gate = deps.presence.shouldBlockDeliver(id, {
      projectPath: body.projectPath,
      allowBusy: body.allowBusy,
    });
    if (gate.block) {
      blocked.push({ agentId: id, reason: gate.reason || 'busy' });
      return false;
    }
    return true;
  });

  if (!allowed.length) {
    return {
      error: `all targets blocked: ${blocked.map((b) => `${b.agentId}(${b.reason})`).join(', ')}`,
    };
  }

  const handoffMeta = {
    changed: body.changed,
    verified: body.verified,
    risk: body.risk,
    next: body.next,
  };

  const messages = allowed.map((to) =>
    deps.bus.publish({
      from,
      to,
      type: body.type || (body.intentId ? 'intent' : 'chat'),
      payload: {
        ...(body.payload || {}),
        ...(text ? { text } : {}),
        intentId: body.intentId,
        wake: handoffMeta,
      },
    })
  );

  const fanout = deps.traffic.recordFanout({
    from,
    peers: allowed,
    messages,
    intentId: body.intentId,
    type: body.type,
  });

  const topology: DeliverResult['topology'] =
    allowed.length > 1
      ? 'fanout'
      : allowed[0] === '*'
        ? 'broadcast'
        : 'unicast';

  const a2aTask = taskFromDeliver({
    id: messages[0]?.id || `task-${Date.now()}`,
    text: text || JSON.stringify(body.payload || {}),
    from,
    to: allowed,
    contextId: body.intentId,
    state: 'submitted',
  });

  deps.ledger?.append({
    kind: 'deliver',
    from,
    to: allowed,
    intentId: body.intentId,
    taskId: a2aTask.id,
    trafficEventId: fanout?.id,
    summary: text.slice(0, 200) || 'deliver',
    files: body.changed,
    meta: { blocked, topology },
  });

  return {
    ok: true,
    delivered: messages.length,
    peers: allowed,
    messages,
    topology,
    trafficEventId: fanout?.id,
    a2aTask,
    blocked: blocked.length ? blocked : undefined,
    lastMile: allowed.map((id) => {
      const dir = lastmileDirFor(deps.paths, id);
      return {
        agentId: id,
        hubInbox: `${dir}/inbox.jsonl`,
        wakeFile: `${dir}/WAKE.md`,
      };
    }),
  };
}
