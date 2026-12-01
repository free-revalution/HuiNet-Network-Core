/**
 * Bus / mailbox / fabric-canvas HTTP routes.
 */

import type * as http from 'http';
import { buildFabricCanvas } from '../json-canvas';
import type { HubHttpHost } from './types';

/** @returns true if the request was handled */
export async function tryBusRoutes(
  hub: HubHttpHost,
  req: http.IncomingMessage,
  res: http.ServerResponse,
  url: URL,
  p: string
): Promise<boolean> {
  if (p === '/api/bus/messages' && req.method === 'GET') {
    const messages = hub.bus.getRecent(100);
    const byAgent: Record<string, number> = {};
    for (const m of messages) {
      const t = m.tokens || 0;
      if (m.from && m.from !== 'ui' && m.from !== '*') {
        byAgent[m.from] = (byAgent[m.from] || 0) + t;
      }
      if (m.to && m.to !== '*' && m.to !== 'hub' && m.to !== 'ui') {
        byAgent[m.to] = (byAgent[m.to] || 0) + t;
      }
    }
    hub.json(res, 200, {
      messages,
      tokenTotals: byAgent,
      tokenSum: messages.reduce((s, m) => s + (m.tokens || 0), 0),
    });
    return true;
  }

  if (p === '/api/bus/send' && req.method === 'POST') {
    // Prefer unified deliver for last-mile + traffic when text is present
    const body = JSON.parse(await hub.readBody(req)) as {
      to?: string | string[];
      from?: string;
      type?: string;
      tokens?: number;
      payload?: unknown;
      message?: unknown;
      text?: string;
    };
    const payload = body.payload ?? body.message ?? {};
    const text =
      typeof body.text === 'string'
        ? body.text
        : typeof payload === 'object' &&
            payload &&
            'text' in (payload as object)
          ? String((payload as { text: unknown }).text || '')
          : '';

    if (body.to && text) {
      const outcome = hub.deliverNetwork({
        to: body.to,
        from: body.from || 'ui',
        text,
        type: body.type || 'chat',
        payload:
          typeof payload === 'object' && payload
            ? (payload as Record<string, unknown>)
            : undefined,
      });
      if ('error' in outcome) {
        hub.json(res, 400, outcome);
        return true;
      }
      hub.json(res, 200, outcome.messages[0] || outcome);
      return true;
    }

    const msg = hub.bus.publish({
      from: body.from || 'ui',
      to: body.to as string,
      type: body.type || 'chat',
      payload,
      tokens: body.tokens,
    });
    hub.json(res, 200, msg);
    return true;
  }

  if (p === '/api/bus/consult' && req.method === 'POST') {
    const body = JSON.parse(await hub.readBody(req)) as {
      to?: string[];
      message?: string;
      from?: string;
      project?: string;
    };
    const targets = (body.to || []).filter(Boolean);
    const text = String(body.message || '').trim();
    if (!targets.length || !text) {
      hub.json(res, 400, { error: 'to[] and message required' });
      return true;
    }
    const outcome = hub.deliverNetwork({
      to: targets,
      from: body.from || 'ui',
      text,
      type: 'consult',
      payload: {
        consult: true,
        peers: targets,
        project: body.project,
      },
    });
    if ('error' in outcome) {
      hub.json(res, 400, outcome);
      return true;
    }
    hub.json(res, 200, {
      ok: true,
      delivered: outcome.delivered,
      peers: outcome.peers,
      messages: outcome.messages,
      topology: outcome.topology,
      trafficEventId: outcome.trafficEventId,
    });
    return true;
  }

  if (p === '/api/fabric/canvas' && req.method === 'GET') {
    const openOnly = url.searchParams.get('open') === '1';
    let agents = hub.enrichAgents();
    if (openOnly) agents = agents.filter((a) => a.a2aOpen);
    const parents = new Set(
      agents
        .filter((a) => a.kind === 'session' && a.parentId)
        .map((a) => a.parentId!)
    );
    agents = agents.filter(
      (a) => a.kind === 'session' || !parents.has(a.id)
    );
    hub.json(
      res,
      200,
      buildFabricCanvas({
        agents,
        messages: hub.bus.getRecent(200),
      })
    );
    return true;
  }

  if (p === '/api/mailbox' && req.method === 'GET') {
    const agentId = url.searchParams.get('agentId');
    if (!agentId) {
      hub.json(res, 400, { error: 'agentId required' });
      return true;
    }
    const unreadOnly = url.searchParams.get('unread') === '1';
    const items = hub.mailbox.list(agentId, { unreadOnly, limit: 50 });
    hub.json(res, 200, {
      agentId,
      unread: hub.mailbox.unreadCount(agentId),
      items,
    });
    return true;
  }

  if (p === '/api/mailbox/read' && req.method === 'POST') {
    const body = JSON.parse(await hub.readBody(req)) as {
      agentId?: string;
      ids?: string[];
      all?: boolean;
    };
    if (!body.agentId) {
      hub.json(res, 400, { error: 'agentId required' });
      return true;
    }
    const marked = body.all
      ? hub.mailbox.markAllRead(body.agentId)
      : hub.mailbox.markRead(body.ids || [], body.agentId);
    hub.json(res, 200, {
      marked,
      unread: hub.mailbox.unreadCount(body.agentId),
    });
    return true;
  }

  return false;
}
