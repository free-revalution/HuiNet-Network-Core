/**
 * HTTP smoke: seed → deliver → lastmile → traffic on an ephemeral LocalHub.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { createLocalHub } from '../LocalHub';
import type { HuiNetPaths } from '../../paths';

function tmpPaths(): HuiNetPaths {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'huinet-http-'));
  const contextDir = path.join(root, 'context');
  fs.mkdirSync(contextDir, { recursive: true });
  return {
    root,
    config: path.join(root, 'config.json'),
    agents: path.join(root, 'agents.yaml'),
    inventory: path.join(root, 'inventory.json'),
    contextDir,
    memoriesDir: path.join(contextDir, 'memories'),
    projectsDir: path.join(contextDir, 'projects'),
    contextIndex: path.join(contextDir, 'index.json'),
    daemonPid: path.join(root, 'daemon.pid'),
    daemonSock: path.join(root, 'huinet.sock'),
    tokenFile: path.join(root, 'token'),
    busLog: path.join(root, 'bus.log'),
  };
}

async function freePort(): Promise<number> {
  const net = await import('net');
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.listen(0, '127.0.0.1', () => {
      const addr = s.address();
      if (!addr || typeof addr === 'string') {
        s.close();
        reject(new Error('no port'));
        return;
      }
      const port = addr.port;
      s.close(() => resolve(port));
    });
    s.on('error', reject);
  });
}

async function httpJson<T>(
  base: string,
  pathname: string,
  init?: RequestInit & { json?: unknown }
): Promise<{ status: number; body: T }> {
  const headers: Record<string, string> = {
    ...(init?.headers as Record<string, string>),
  };
  let body = init?.body;
  if (init?.json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(init.json);
  }
  const res = await fetch(`${base}${pathname}`, { ...init, headers, body });
  const text = await res.text();
  const parsed = text ? (JSON.parse(text) as T) : ({} as T);
  return { status: res.status, body: parsed };
}

describe('LocalHub HTTP waist', () => {
  it('demo seed → deliver fanout → lastmile + traffic', async () => {
    const paths = tmpPaths();
    const httpPort = await freePort();
    const wsPort = await freePort();
    const hub = createLocalHub({
      paths,
      config: {
        host: '127.0.0.1',
        httpPort,
        wsPort,
        version: '2.0.0-test',
      },
    });

    await hub.start();
    const base = `http://127.0.0.1:${httpPort}`;

    try {
      const health = await httpJson<{ ok: boolean }>(base, '/api/health');
      expect(health.status).toBe(200);
      expect(health.body.ok).toBe(true);

      const seeded = await httpJson<{ seeded: number }>(base, '/api/demo/seed', {
        method: 'POST',
        json: { open: true },
      });
      expect(seeded.status).toBe(200);
      expect(seeded.body.seeded).toBeGreaterThan(0);

      const delivered = await httpJson<{
        ok: boolean;
        delivered: number;
        topology: string;
        peers: string[];
        lastMile: Array<{ agentId: string; wakeFile: string; hubInbox: string }>;
      }>(base, '/api/deliver', {
        method: 'POST',
        json: {
          to: ['demo-coder', 'demo-researcher'],
          text: 'http waist fanout',
          from: 'jest',
        },
      });
      expect(delivered.status).toBe(200);
      expect(delivered.body.ok).toBe(true);
      expect(delivered.body.delivered).toBe(2);
      expect(delivered.body.topology).toBe('fanout');
      expect(delivered.body.lastMile).toHaveLength(2);

      // last-mile files written by LocalHub bus hook
      for (const lm of delivered.body.lastMile) {
        expect(fs.existsSync(lm.wakeFile)).toBe(true);
        expect(fs.existsSync(lm.hubInbox)).toBe(true);
        expect(fs.readFileSync(lm.hubInbox, 'utf-8')).toContain(
          'http waist fanout'
        );
      }

      const lastmile = await httpJson<{
        agentId: string;
        wake: string;
        inbox: string;
      }>(base, '/api/lastmile?agentId=demo-coder');
      expect(lastmile.status).toBe(200);
      expect(lastmile.body.agentId).toBe('demo-coder');
      expect(lastmile.body.wake).toContain('WAKE.md');

      const traffic = await httpJson<{
        totals: { events: number; tokens: number };
        byTopology: Array<{ topology: string; events: number }>;
      }>(base, '/api/traffic?limit=20');
      expect(traffic.status).toBe(200);
      expect(traffic.body.totals.events).toBeGreaterThan(0);
      expect(
        traffic.body.byTopology.find((b) => b.topology === 'fanout')?.events
      ).toBeGreaterThanOrEqual(1);

      const anp = await httpJson<{ items: unknown[] }>(
        base,
        '/.well-known/agent-descriptions'
      );
      expect(anp.status).toBe(200);
      expect(Array.isArray(anp.body.items)).toBe(true);
    } finally {
      await hub.stop();
    }
  }, 30000);
});
