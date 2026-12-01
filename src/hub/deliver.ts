/**
 * Unified network deliver — bus publish + fanout traffic + last-mile paths.
 * Shared by HTTP /api/deliver, MCP, and CLI.
 */

import type { HuiNetPaths } from '../paths';
import type { BusMessage, MessageBus } from './bus';
import type { IntentStore } from './intent-store';
import { lastmileDirFor } from './lastmile';
import type { TrafficLedger } from './traffic';

export interface DeliverInput {
  to?: string | string[];
  from?: string;
  text?: string;
  intentId?: string;
  type?: string;
  payload?: Record<string, unknown>;
}

export interface DeliverResult {
  ok: true;
  delivered: number;
  peers: string[];
  messages: BusMessage[];
  topology: 'unicast' | 'fanout' | 'broadcast';
  trafficEventId?: string;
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
  const messages = targets.map((to) =>
    deps.bus.publish({
      from,
      to,
      type: body.type || (body.intentId ? 'intent' : 'chat'),
      payload: {
        ...(body.payload || {}),
        ...(text ? { text } : {}),
        intentId: body.intentId,
      },
    })
  );

  const fanout = deps.traffic.recordFanout({
    from,
    peers: targets,
    messages,
    intentId: body.intentId,
    type: body.type,
  });

  const topology: DeliverResult['topology'] =
    targets.length > 1
      ? 'fanout'
      : targets[0] === '*'
        ? 'broadcast'
        : 'unicast';

  return {
    ok: true,
    delivered: messages.length,
    peers: targets,
    messages,
    topology,
    trafficEventId: fanout?.id,
    lastMile: targets.map((id) => {
      const dir = lastmileDirFor(deps.paths, id);
      return {
        agentId: id,
        hubInbox: `${dir}/inbox.jsonl`,
        wakeFile: `${dir}/WAKE.md`,
      };
    }),
  };
}
