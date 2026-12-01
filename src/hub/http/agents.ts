/**
 * Agent inventory / A2A join HTTP routes.
 */

import type * as http from 'http';
import { readTranscript } from '../../inventory';
import {
  agentIdToMcpTarget,
  buildMcpSnippet,
  wireMcpTarget,
} from '../../mcp/install';
import { setA2aOpen } from '../network-access';
import type { HubHttpHost } from './types';

/** @returns true if the request was handled */
export async function tryAgentRoutes(
  hub: HubHttpHost,
  req: http.IncomingMessage,
  res: http.ServerResponse,
  url: URL,
  p: string
): Promise<boolean> {
  if (p === '/api/agents' && req.method === 'GET') {
    hub.json(res, 200, { agents: hub.enrichAgents() });
    return true;
  }

  if (p === '/api/agents/scan' && req.method === 'POST') {
    await hub.refreshInventory();
    hub.json(res, 200, { agents: hub.enrichAgents() });
    return true;
  }

  if (p === '/api/agents/connected' && req.method === 'GET') {
    hub.json(res, 200, { agents: hub.directory.getConnected() });
    return true;
  }

  if (p === '/api/agents/connect-all' && req.method === 'POST') {
    hub.json(res, 200, hub.connectAllSupported());
    return true;
  }

  if (p === '/api/agents/disconnect-all' && req.method === 'POST') {
    hub.json(res, 200, hub.disconnectAll());
    return true;
  }

  const a2aMatch = p.match(/^\/api\/agents\/([^/]+)\/a2a$/);
  if (a2aMatch && req.method === 'POST') {
    const id = decodeURIComponent(a2aMatch[1]);
    const body = JSON.parse(await hub.readBody(req)) as { open?: boolean };
    const open = Boolean(body.open);
    const mcpTarget = agentIdToMcpTarget(id);
    const found = hub.directory.listAll().find((a) => a.id === id);
    const parentId = found?.parentId;

    let wireResult = null;
    if (open && mcpTarget) {
      wireResult = wireMcpTarget(
        mcpTarget,
        buildMcpSnippet(hub.token).mcpServers.huinet
      );
    }
    setA2aOpen(id, open, hub.paths);
    if (parentId) setA2aOpen(parentId, open, hub.paths);

    const agent = hub.enrichAgents().find((a) => a.id === id);
    hub.json(res, 200, {
      agent,
      wire: wireResult,
      message: open
        ? mcpTarget
          ? 'Opened on A2A and MCP wired'
          : 'Opened on A2A (no MCP adapter for this agent)'
        : 'Closed on A2A network',
    });
    return true;
  }

  const agentTranscript = p.match(/^\/api\/agents\/([^/]+)\/transcript$/);
  if (agentTranscript && req.method === 'GET') {
    const id = decodeURIComponent(agentTranscript[1]);
    const agent = hub.directory.listAll().find((a) => a.id === id);
    if (!agent) {
      hub.json(res, 404, { error: 'not found' });
      return true;
    }
    const limit = Number(url.searchParams.get('limit') || 80);
    hub.json(
      res,
      200,
      readTranscript(agent, {
        limit: Number.isFinite(limit) ? limit : 80,
      })
    );
    return true;
  }

  const agentGet = p.match(/^\/api\/agents\/([^/]+)$/);
  if (agentGet && req.method === 'GET') {
    const id = decodeURIComponent(agentGet[1]);
    const agent = hub.enrichAgents().find((a) => a.id === id);
    if (!agent) {
      hub.json(res, 404, { error: 'not found' });
      return true;
    }
    hub.json(res, 200, agent);
    return true;
  }

  return false;
}
