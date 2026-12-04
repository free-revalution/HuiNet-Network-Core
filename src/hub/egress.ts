/**
 * Optional A2A HTTP egress — forward a local deliver to a remote A2A-compatible endpoint.
 * Not the hot path; used when a peer lives off this machine.
 */

import { taskFromDeliver, type A2aTask } from '../protocol/a2a-shapes';

export interface EgressTarget {
  /** Base URL of remote agent or hub, e.g. https://agent.example.com */
  baseUrl: string;
  /** Path for message/task send (default HuiNet-compatible /api/deliver) */
  deliverPath?: string;
  /** Optional Bearer token */
  token?: string;
  /** Fetch override (tests) */
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export interface EgressDeliverInput {
  to: string | string[];
  from?: string;
  text: string;
  intentId?: string;
  type?: string;
  changed?: string[];
  verified?: string[];
  risk?: string[];
  next?: string[];
}

export interface EgressResult {
  ok: boolean;
  status: number;
  a2aTask: A2aTask;
  remoteBody?: unknown;
  error?: string;
}

function joinUrl(base: string, path: string): string {
  const b = base.replace(/\/$/, '');
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${b}${p}`;
}

/**
 * POST an A2A-shaped deliver payload to a remote HTTP endpoint.
 * Default path `/api/deliver` matches HuiNet hubs; override for strict A2A servers.
 */
export async function egressDeliver(
  target: EgressTarget,
  input: EgressDeliverInput
): Promise<EgressResult> {
  const fetchImpl = target.fetchImpl || fetch;
  const path = target.deliverPath || '/api/deliver';
  const a2aTask = taskFromDeliver({
    id: `egress-${Date.now().toString(36)}`,
    text: input.text,
    from: input.from || 'egress',
    to: input.to,
    contextId: input.intentId,
    state: 'submitted',
  });

  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    target.timeoutMs ?? 15000
  );

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
    if (target.token) headers.Authorization = `Bearer ${target.token}`;

    const res = await fetchImpl(joinUrl(target.baseUrl, path), {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        to: input.to,
        from: input.from || 'egress',
        text: input.text,
        intentId: input.intentId,
        type: input.type || 'chat',
        changed: input.changed,
        verified: input.verified,
        risk: input.risk,
        next: input.next,
        allowBusy: true,
        a2aTask,
      }),
    });

    const text = await res.text();
    let remoteBody: unknown = {};
    try {
      remoteBody = text ? JSON.parse(text) : {};
    } catch {
      remoteBody = { raw: text };
    }

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        a2aTask,
        remoteBody,
        error: `egress HTTP ${res.status}`,
      };
    }

    return { ok: true, status: res.status, a2aTask, remoteBody };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      a2aTask,
      error: (err as Error).message,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetch a remote Agent Card (well-known or HuiNet card URL).
 */
export async function fetchRemoteAgentCard(
  cardUrl: string,
  options?: { token?: string; fetchImpl?: typeof fetch; timeoutMs?: number }
): Promise<{ ok: boolean; card?: Record<string, unknown>; error?: string }> {
  const fetchImpl = options?.fetchImpl || fetch;
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    options?.timeoutMs ?? 10000
  );
  try {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (options?.token) headers.Authorization = `Bearer ${options.token}`;
    const res = await fetchImpl(cardUrl, { headers, signal: controller.signal });
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }
    const card = (await res.json()) as Record<string, unknown>;
    return { ok: true, card };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  } finally {
    clearTimeout(timer);
  }
}
