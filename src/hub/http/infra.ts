/**
 * Infrastructure HTTP routes — presence, lease, ledger (P0–P3 socket surface).
 */

import type * as http from 'http';
import { egressDeliver, fetchRemoteAgentCard } from '../egress';
import type { HubHttpHost } from './types';

export async function tryInfraRoutes(
  hub: HubHttpHost,
  req: http.IncomingMessage,
  res: http.ServerResponse,
  url: URL,
  p: string
): Promise<boolean> {
  if (p === '/api/v1/register' && req.method === 'POST') {
    try {
      const body = JSON.parse(await hub.readBody(req)) as {
        agentId?: string;
        harness?: string;
        projectPath?: string;
        sessionId?: string;
        skills?: string[];
        state?: 'idle' | 'busy' | 'offline';
        meta?: Record<string, unknown>;
      };
      if (!body.agentId) {
        hub.json(res, 400, { error: 'agentId required' });
        return true;
      }
      const rec = hub.presence.register(body as { agentId: string });
      hub.ledger.append({
        kind: 'register',
        agentId: rec.agentId,
        projectPath: rec.projectPath,
        summary: `register ${rec.agentId}`,
      });
      hub.json(res, 200, rec);
    } catch (err) {
      hub.json(res, 400, { error: (err as Error).message });
    }
    return true;
  }

  if (p === '/api/v1/heartbeat' && req.method === 'POST') {
    try {
      const body = JSON.parse(await hub.readBody(req)) as {
        agentId?: string;
        state?: 'idle' | 'busy' | 'offline';
        projectPath?: string;
      };
      if (!body.agentId) {
        hub.json(res, 400, { error: 'agentId required' });
        return true;
      }
      const rec = hub.presence.heartbeat(body.agentId, {
        state: body.state,
        projectPath: body.projectPath,
      });
      if (!rec) {
        hub.json(res, 404, { error: 'not registered — call /api/v1/register first' });
        return true;
      }
      hub.json(res, 200, rec);
    } catch (err) {
      hub.json(res, 400, { error: (err as Error).message });
    }
    return true;
  }

  if (p === '/api/v1/presence' && req.method === 'GET') {
    hub.json(res, 200, {
      agents: hub.presence.list(),
      leases: hub.presence.listLeases(),
    });
    return true;
  }

  if (p === '/api/v1/lease' && req.method === 'POST') {
    try {
      const body = JSON.parse(await hub.readBody(req)) as {
        agentId?: string;
        projectPath?: string;
        ttlMs?: number;
        reason?: string;
        force?: boolean;
      };
      if (!body.agentId || !body.projectPath) {
        hub.json(res, 400, { error: 'agentId and projectPath required' });
        return true;
      }
      // Ensure presence row exists
      if (!hub.presence.get(body.agentId)) {
        hub.presence.register({
          agentId: body.agentId,
          projectPath: body.projectPath,
          state: 'busy',
        });
      }
      const result = hub.presence.acquireLease({
        agentId: body.agentId,
        projectPath: body.projectPath,
        ttlMs: body.ttlMs,
        reason: body.reason,
        force: body.force,
      });
      if (!result.ok) {
        hub.json(res, 409, result);
        return true;
      }
      hub.ledger.append({
        kind: 'lease_acquire',
        agentId: body.agentId,
        projectPath: body.projectPath,
        summary: `lease ${result.lease.leaseId}`,
        meta: { leaseId: result.lease.leaseId },
      });
      hub.json(res, 200, result);
    } catch (err) {
      hub.json(res, 400, { error: (err as Error).message });
    }
    return true;
  }

  if (p === '/api/v1/lease/release' && req.method === 'POST') {
    try {
      const body = JSON.parse(await hub.readBody(req)) as {
        agentId?: string;
        projectPath?: string;
        leaseId?: string;
      };
      if (!body.agentId) {
        hub.json(res, 400, { error: 'agentId required' });
        return true;
      }
      const result = hub.presence.releaseLease({
        agentId: body.agentId,
        projectPath: body.projectPath,
        leaseId: body.leaseId,
      });
      if (result.released) {
        hub.ledger.append({
          kind: 'lease_release',
          agentId: body.agentId,
          projectPath: result.released.projectPath,
          summary: `release ${result.released.leaseId}`,
        });
      }
      hub.json(res, 200, result);
    } catch (err) {
      hub.json(res, 400, { error: (err as Error).message });
    }
    return true;
  }

  if (p === '/api/v1/ledger' && req.method === 'GET') {
    const limit = Number(url.searchParams.get('limit') || 100) || 100;
    const kind = url.searchParams.get('kind') as
      | 'deliver'
      | 'lease_acquire'
      | 'lease_release'
      | 'register'
      | 'outcome'
      | 'failure'
      | 'wake'
      | null;
    const agentId = url.searchParams.get('agentId') || undefined;
    hub.json(res, 200, {
      events: hub.ledger.list({
        limit,
        kind: kind || undefined,
        agentId,
      }),
    });
    return true;
  }

  if (p === '/api/v1/ledger/export' && req.method === 'GET') {
    const limit = Number(url.searchParams.get('limit') || 500) || 500;
    const text = hub.ledger.exportJsonl(limit);
    res.writeHead(200, {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(text + (text ? '\n' : ''));
    return true;
  }

  /** Optional off-box A2A HTTP forward (P5). */
  if (p === '/api/v1/egress' && req.method === 'POST') {
    try {
      const body = JSON.parse(await hub.readBody(req)) as {
        baseUrl?: string;
        deliverPath?: string;
        token?: string;
        to?: string | string[];
        from?: string;
        text?: string;
        intentId?: string;
        changed?: string[];
        verified?: string[];
        risk?: string[];
        next?: string[];
      };
      if (!body.baseUrl || !body.to || !body.text) {
        hub.json(res, 400, { error: 'baseUrl, to, and text required' });
        return true;
      }
      const result = await egressDeliver(
        {
          baseUrl: body.baseUrl,
          deliverPath: body.deliverPath,
          token: body.token,
        },
        {
          to: body.to,
          from: body.from || 'hub-egress',
          text: body.text,
          intentId: body.intentId,
          changed: body.changed,
          verified: body.verified,
          risk: body.risk,
          next: body.next,
        }
      );
      hub.ledger.append({
        kind: result.ok ? 'outcome' : 'failure',
        from: body.from || 'hub-egress',
        to: body.to,
        summary: `egress ${body.baseUrl}`,
        error: result.error,
        meta: { status: result.status, a2aTaskId: result.a2aTask.id },
      });
      hub.json(res, result.ok ? 200 : 502, result);
    } catch (err) {
      hub.json(res, 400, { error: (err as Error).message });
    }
    return true;
  }

  if (p === '/api/v1/egress/card' && req.method === 'GET') {
    const cardUrl = url.searchParams.get('url') || '';
    if (!cardUrl) {
      hub.json(res, 400, { error: 'url query required' });
      return true;
    }
    const result = await fetchRemoteAgentCard(cardUrl);
    hub.json(res, result.ok ? 200 : 502, result);
    return true;
  }

  return false;
}
