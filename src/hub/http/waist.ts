/**
 * Network waist HTTP routes — discovery, intent, resolve, deliver, plane, traffic, last-mile.
 */

import type * as http from 'http';
import { INTENT_SCHEMA } from '../intent-store';
import { buildAgentCard, buildHubCard } from '../agent-card';
import { lastmileDirFor } from '../lastmile';
import { resolveCapability } from '../resolve';
import type { HubHttpHost } from './types';

/** @returns true if the request was handled */
export async function tryWaistRoutes(
  hub: HubHttpHost,
  req: http.IncomingMessage,
  res: http.ServerResponse,
  url: URL,
  p: string
): Promise<boolean> {
  if (p === '/api/demo/seed' && req.method === 'POST') {
    let open = true;
    try {
      const raw = await hub.readBody(req);
      if (raw.trim()) {
        const body = JSON.parse(raw) as { open?: boolean };
        if (body.open === false) open = false;
      }
    } catch {
      // empty body is fine
    }
    hub.json(res, 200, hub.seedDemoPeers({ open }));
    return true;
  }

  if (
    (p === '/.well-known/agent.json' || p === '/api/card') &&
    req.method === 'GET'
  ) {
    hub.json(
      res,
      200,
      buildHubCard({ ...hub.hubUrls(), agents: hub.enrichAgents() })
    );
    return true;
  }

  if (
    (p === '/.well-known/huinet/agents' || p === '/api/network/directory') &&
    req.method === 'GET'
  ) {
    const agents = hub.enrichAgents();
    const urls = hub.hubUrls();
    hub.json(res, 200, {
      '@context': 'https://huinet.local/network',
      '@type': 'CollectionPage',
      url: `${urls.httpUrl}/.well-known/huinet/agents`,
      items: agents.map((a) => ({
        '@type': 'AgentDescription',
        name: a.title || a.name,
        '@id': `${urls.httpUrl}/api/agents/${encodeURIComponent(a.id)}/card`,
        agentId: a.id,
        kind: a.kind || 'runtime',
        parentId: a.parentId,
        project: a.project,
        a2aOpen: a.a2aOpen,
        presence: a.presence,
      })),
    });
    return true;
  }

  if (
    (p === '/.well-known/agent-descriptions' || p === '/api/network/anp') &&
    req.method === 'GET'
  ) {
    const agents = hub.enrichAgents();
    const urls = hub.hubUrls();
    hub.json(res, 200, {
      '@context': {
        '@vocab': 'https://schema.org/',
        ad: 'https://agent-network-protocol.com/ad#',
      },
      '@type': 'CollectionPage',
      url: `${urls.httpUrl}/.well-known/agent-descriptions`,
      name: 'HuiNet local agent descriptions',
      description:
        'Localhost ANP-shaped directory — not a public internet registry',
      items: agents.map((a) => ({
        '@type': 'ad:AgentDescription',
        name: a.title || a.name,
        '@id': `${urls.httpUrl}/api/agents/${encodeURIComponent(a.id)}/card`,
      })),
    });
    return true;
  }

  if (p === '/api/intent/schema' && req.method === 'GET') {
    hub.json(res, 200, INTENT_SCHEMA);
    return true;
  }

  if (p === '/api/intent/import' && req.method === 'POST') {
    try {
      const body = JSON.parse(await hub.readBody(req)) as {
        intents?: Array<Record<string, unknown>>;
        jsonl?: string;
      };
      let rows: Array<Record<string, unknown>> = [];
      if (Array.isArray(body.intents)) rows = body.intents;
      else if (typeof body.jsonl === 'string') {
        rows = body.jsonl
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => JSON.parse(line) as Record<string, unknown>);
      }
      const result = hub.intents.importMany(rows as Array<{ goal?: string }>);
      hub.json(res, 200, {
        ok: true,
        imported: result.imported.length,
        skipped: result.skipped,
        intents: result.imported,
      });
    } catch (err) {
      hub.json(res, 400, { error: (err as Error).message });
    }
    return true;
  }

  if (p === '/api/intent' && req.method === 'GET') {
    const status = url.searchParams.get('status') as
      | 'open'
      | 'routed'
      | 'closed'
      | null;
    hub.json(res, 200, {
      intents: hub.intents.list({
        status: status || undefined,
        limit: Number(url.searchParams.get('limit') || 50) || 50,
      }),
    });
    return true;
  }

  if (p === '/api/intent' && req.method === 'POST') {
    try {
      const body = JSON.parse(await hub.readBody(req));
      hub.json(res, 200, hub.intents.create(body));
    } catch (err) {
      hub.json(res, 400, { error: (err as Error).message });
    }
    return true;
  }

  const intentStatus = p.match(/^\/api\/intent\/([^/]+)\/status$/);
  if (intentStatus && req.method === 'POST') {
    const id = decodeURIComponent(intentStatus[1]);
    const body = JSON.parse(await hub.readBody(req)) as {
      status?: 'open' | 'routed' | 'closed';
    };
    const doc = hub.intents.updateStatus(id, body.status || 'routed');
    if (!doc) {
      hub.json(res, 404, { error: 'not found' });
      return true;
    }
    hub.json(res, 200, doc);
    return true;
  }

  if (p === '/api/resolve' && req.method === 'GET') {
    const capability = url.searchParams.get('capability') || undefined;
    const caps = url.searchParams.get('capabilities');
    const project = url.searchParams.get('project') || undefined;
    const openOnly = url.searchParams.get('open') !== '0';
    const includeSessions =
      url.searchParams.get('sessions') === '1' ||
      url.searchParams.get('includeSessions') === '1';
    const hits = resolveCapability(hub.enrichAgents(), hub.hubUrls(), {
      capability,
      capabilities: caps
        ? caps
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined,
      project,
      openOnly,
      includeSessions,
    });
    hub.json(res, 200, {
      query: { capability, capabilities: caps, project, openOnly },
      hits,
    });
    return true;
  }

  if (p === '/api/deliver' && req.method === 'POST') {
    const body = JSON.parse(await hub.readBody(req));
    const outcome = hub.deliverNetwork(body);
    if ('error' in outcome) {
      hub.json(res, 400, outcome);
      return true;
    }
    hub.json(res, 200, outcome);
    return true;
  }

  if (p === '/api/traffic' && req.method === 'GET') {
    const limit = Number(url.searchParams.get('limit') || 40) || 40;
    hub.json(res, 200, hub.traffic.report(limit));
    return true;
  }

  if (p === '/api/lastmile' && req.method === 'GET') {
    const agentId = url.searchParams.get('agentId') || '';
    if (!agentId) {
      hub.json(res, 400, { error: 'agentId required' });
      return true;
    }
    const dir = lastmileDirFor(hub.paths, agentId);
    hub.json(res, 200, {
      agentId,
      dir,
      wake: `${dir}/WAKE.md`,
      inbox: `${dir}/inbox.jsonl`,
    });
    return true;
  }

  if (p === '/api/plane' && req.method === 'GET') {
    hub.json(res, 200, {
      entries: hub.plane.list({
        kind:
          (url.searchParams.get('kind') as
            | 'claim'
            | 'evidence'
            | 'decision'
            | 'critique'
            | null) || undefined,
        intentId: url.searchParams.get('intentId') || undefined,
        project: url.searchParams.get('project') || undefined,
        limit: Number(url.searchParams.get('limit') || 80) || 80,
      }),
    });
    return true;
  }

  if (p === '/api/plane' && req.method === 'POST') {
    try {
      const body = JSON.parse(await hub.readBody(req));
      hub.json(res, 200, hub.plane.post(body));
    } catch (err) {
      hub.json(res, 400, { error: (err as Error).message });
    }
    return true;
  }

  // Agent card (waist discovery surface)
  const agentCard = p.match(/^\/api\/agents\/([^/]+)\/card$/);
  if (agentCard && req.method === 'GET') {
    const id = decodeURIComponent(agentCard[1]);
    const agent = hub.enrichAgents().find((a) => a.id === id);
    if (!agent) {
      hub.json(res, 404, { error: 'not found' });
      return true;
    }
    hub.json(res, 200, buildAgentCard(agent, hub.hubUrls()));
    return true;
  }

  return false;
}
