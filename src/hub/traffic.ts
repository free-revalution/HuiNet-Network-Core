/**
 * Traffic ledger — bus hops ↔ topology class ↔ induced token estimate.
 * Inspired by multi-agent topology traffic papers (Agentraffic / G-Designer).
 */

import * as fs from 'fs';
import type { HuiNetPaths } from '../paths';
import type { BusMessage } from './bus';

export type TopologyClass = 'unicast' | 'fanout' | 'broadcast';

export interface TrafficEvent {
  id: string;
  at: number;
  topology: TopologyClass;
  from: string;
  to: string | string[];
  hops: number;
  bytes: number;
  tokens: number;
  type: string;
  messageIds: string[];
  intentId?: string;
}

export interface TopologyBucket {
  topology: TopologyClass;
  events: number;
  hops: number;
  bytes: number;
  tokens: number;
  /** Rough relative cost vs unicast baseline (tokens/event). */
  tokensPerEvent: number;
}

export interface TrafficReport {
  generatedAt: number;
  windowEvents: number;
  totals: {
    events: number;
    hops: number;
    bytes: number;
    tokens: number;
  };
  byTopology: TopologyBucket[];
  /** Induced-cost hint: fanout/broadcast vs unicast token multiple */
  relativeToUnicast: Record<TopologyClass, number | null>;
  recent: TrafficEvent[];
}

interface TrafficState {
  events: TrafficEvent[];
}

const MAX_EVENTS = 2000;

function trafficPath(paths: HuiNetPaths): string {
  return `${paths.root}/traffic.json`;
}

function load(paths: HuiNetPaths): TrafficState {
  try {
    const raw = fs.readFileSync(trafficPath(paths), 'utf-8');
    const parsed = JSON.parse(raw) as TrafficState;
    if (Array.isArray(parsed.events)) return parsed;
  } catch {
    // ignore
  }
  return { events: [] };
}

function save(state: TrafficState, paths: HuiNetPaths): void {
  fs.mkdirSync(paths.root, { recursive: true });
  fs.writeFileSync(trafficPath(paths), JSON.stringify(state, null, 2), 'utf-8');
}

export function classifyTopology(
  to: string | string[],
  options?: { hopCount?: number }
): TopologyClass {
  if (Array.isArray(to)) {
    if (to.length > 1) return 'fanout';
    if (to[0] === '*') return 'broadcast';
    return 'unicast';
  }
  if (to === '*') return 'broadcast';
  if (options?.hopCount && options.hopCount > 1) return 'fanout';
  return 'unicast';
}

function payloadBytes(payload: unknown): number {
  try {
    return Buffer.byteLength(JSON.stringify(payload ?? ''), 'utf-8');
  } catch {
    return 0;
  }
}

export class TrafficLedger {
  constructor(private paths: HuiNetPaths) {}

  record(input: {
    topology: TopologyClass;
    from: string;
    to: string | string[];
    hops: number;
    bytes: number;
    tokens: number;
    type: string;
    messageIds: string[];
    intentId?: string;
  }): TrafficEvent {
    const event: TrafficEvent = {
      id: `traf-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      at: Date.now(),
      ...input,
    };
    const state = load(this.paths);
    state.events.unshift(event);
    if (state.events.length > MAX_EVENTS) state.events.length = MAX_EVENTS;
    save(state, this.paths);
    return event;
  }

  /** Record a single bus hop (unicast or broadcast). */
  recordBusMessage(msg: BusMessage): TrafficEvent {
    const topology = classifyTopology(msg.to);
    return this.record({
      topology,
      from: msg.from,
      to: msg.to,
      hops: topology === 'broadcast' ? 1 : 1,
      bytes: payloadBytes(msg.payload),
      tokens: msg.tokens,
      type: msg.type,
      messageIds: [msg.id],
      intentId:
        msg.payload &&
        typeof msg.payload === 'object' &&
        'intentId' in (msg.payload as object)
          ? String((msg.payload as { intentId?: string }).intentId || '') ||
            undefined
          : undefined,
    });
  }

  /** Record a multi-peer deliver as one fanout event (plus per-hop already logged). */
  recordFanout(input: {
    from: string;
    peers: string[];
    messages: BusMessage[];
    intentId?: string;
    type?: string;
  }): TrafficEvent | null {
    if (input.peers.length <= 1) return null;
    const tokens = input.messages.reduce((s, m) => s + (m.tokens || 0), 0);
    const bytes = input.messages.reduce(
      (s, m) => s + payloadBytes(m.payload),
      0
    );
    return this.record({
      topology: 'fanout',
      from: input.from,
      to: input.peers,
      hops: input.peers.length,
      bytes,
      tokens,
      type: 'topology.fanout',
      messageIds: input.messages.map((m) => m.id),
      intentId: input.intentId,
    });
  }

  report(limit = 40): TrafficReport {
    const events = load(this.paths).events;
    const hopEvents = events.filter((e) => e.type !== 'topology.fanout');
    const buckets = new Map<TopologyClass, TopologyBucket>();
    for (const t of ['unicast', 'fanout', 'broadcast'] as TopologyClass[]) {
      buckets.set(t, {
        topology: t,
        events: 0,
        hops: 0,
        bytes: 0,
        tokens: 0,
        tokensPerEvent: 0,
      });
    }
    for (const e of hopEvents) {
      const b = buckets.get(e.topology)!;
      b.events += 1;
      b.hops += e.hops;
      b.bytes += e.bytes;
      b.tokens += e.tokens;
    }
    for (const e of events.filter((x) => x.type === 'topology.fanout')) {
      const b = buckets.get('fanout')!;
      b.events += 1;
      b.hops += e.hops;
      b.bytes += e.bytes;
      b.tokens += e.tokens;
    }
    for (const b of buckets.values()) {
      b.tokensPerEvent = b.events ? b.tokens / b.events : 0;
    }
    const byTopology = [...buckets.values()];
    const uni = buckets.get('unicast')!.tokensPerEvent;
    const relativeToUnicast: Record<TopologyClass, number | null> = {
      unicast: uni ? 1 : null,
      fanout:
        uni && buckets.get('fanout')!.events
          ? buckets.get('fanout')!.tokensPerEvent / uni
          : null,
      broadcast:
        uni && buckets.get('broadcast')!.events
          ? buckets.get('broadcast')!.tokensPerEvent / uni
          : null,
    };
    const totals = {
      events: hopEvents.length,
      hops: hopEvents.reduce((s, e) => s + e.hops, 0),
      bytes: hopEvents.reduce((s, e) => s + e.bytes, 0),
      tokens: hopEvents.reduce((s, e) => s + e.tokens, 0),
    };
    return {
      generatedAt: Date.now(),
      windowEvents: Math.min(limit, events.length),
      totals,
      byTopology,
      relativeToUnicast,
      recent: events.slice(0, limit),
    };
  }
}

export function createTrafficLedger(paths: HuiNetPaths): TrafficLedger {
  return new TrafficLedger(paths);
}
