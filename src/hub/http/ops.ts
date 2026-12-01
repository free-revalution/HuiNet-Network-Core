/**
 * Doctor / net / terminal / MCP / static UI HTTP routes.
 */

import type * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';
import {
  agentIdToMcpTarget,
  buildMcpSnippet,
  isMcpWired,
  wireMcpTarget,
} from '../../mcp/install';
import { setA2aOpen } from '../network-access';
import { netFetch } from '../net-bridge';
import { runTerminal } from '../terminal';
import type { HubHttpHost } from './types';

export async function tryOpsRoutes(
  hub: HubHttpHost,
  req: http.IncomingMessage,
  res: http.ServerResponse,
  p: string
): Promise<boolean> {
  if (p === '/api/doctor' && req.method === 'GET') {
    hub.json(res, 200, hub.runDoctor());
    return true;
  }

  if (p === '/api/net/fetch' && req.method === 'POST') {
    const body = JSON.parse(await hub.readBody(req)) as {
      url?: string;
      method?: string;
      headers?: Record<string, string>;
      body?: string;
      timeoutMs?: number;
    };
    if (!body.url) {
      hub.json(res, 400, { error: 'url required' });
      return true;
    }
    try {
      const result = await netFetch({
        url: body.url,
        method: body.method,
        headers: body.headers,
        body: body.body,
        timeoutMs: body.timeoutMs,
      });
      hub.bus.publish({
        from: 'hub-net',
        to: '*',
        type: 'net_fetch',
        payload: {
          url: result.url,
          status: result.status,
          ms: result.ms,
          truncated: result.truncated,
        },
      });
      hub.json(res, 200, result);
    } catch (err) {
      hub.json(res, 400, { error: (err as Error).message });
    }
    return true;
  }

  if (p === '/api/terminal/run' && req.method === 'POST') {
    const body = JSON.parse(await hub.readBody(req)) as {
      command?: string;
      cwd?: string;
      timeoutMs?: number;
    };
    if (!body.command) {
      hub.json(res, 400, { error: 'command required' });
      return true;
    }
    try {
      hub.json(
        res,
        200,
        await runTerminal({
          command: body.command,
          cwd: body.cwd,
          timeoutMs: body.timeoutMs,
        })
      );
    } catch (err) {
      hub.json(res, 400, { error: (err as Error).message });
    }
    return true;
  }

  if (p === '/api/mcp/config' && req.method === 'GET') {
    hub.json(res, 200, hub.buildMcpConfigSnippet());
    return true;
  }

  if (p === '/api/mcp/status' && req.method === 'GET') {
    hub.json(res, 200, {
      claude: isMcpWired('claude'),
      cursor: isMcpWired('cursor'),
      codex: isMcpWired('codex'),
    });
    return true;
  }

  if (p === '/api/mcp/wire' && req.method === 'POST') {
    const body = JSON.parse(await hub.readBody(req)) as {
      target?: string;
      agentId?: string;
      openA2a?: boolean;
    };
    const target =
      body.target ||
      (body.agentId ? agentIdToMcpTarget(body.agentId) : null);
    if (!target) {
      hub.json(res, 400, {
        error: 'Provide target (claude|cursor|codex) or a supported agentId',
      });
      return true;
    }
    const result = wireMcpTarget(
      target,
      buildMcpSnippet(hub.token).mcpServers.huinet
    );
    const agentId = body.agentId || target;
    if (body.openA2a !== false) {
      setA2aOpen(
        agentId === 'claude' ? 'claude-code' : agentId,
        true,
        hub.paths
      );
    }
    hub.json(res, 200, result);
    return true;
  }

  if (p === '/api/mcp/wire-all' && req.method === 'POST') {
    hub.json(res, 200, hub.connectAllSupported());
    return true;
  }

  if (p === '/' || p === '/index.html') {
    const uiPath = hub.findUiIndex();
    if (uiPath) {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(fs.readFileSync(uiPath));
      return true;
    }
    hub.json(res, 200, {
      name: 'HuiNet Local Hub',
      status: hub.getStatus(),
      hint: 'Open the desktop app or use the CLI',
    });
    return true;
  }

  if (p.startsWith('/assets/')) {
    const uiRoot = hub.findUiRoot();
    if (uiRoot) {
      const file = path.join(uiRoot, p.slice(1));
      if (fs.existsSync(file)) {
        const ext = path.extname(file);
        const types: Record<string, string> = {
          '.js': 'application/javascript',
          '.css': 'text/css',
          '.svg': 'image/svg+xml',
          '.html': 'text/html',
        };
        res.writeHead(200, {
          'Content-Type': types[ext] || 'application/octet-stream',
        });
        res.end(fs.readFileSync(file));
        return true;
      }
    }
  }

  return false;
}
