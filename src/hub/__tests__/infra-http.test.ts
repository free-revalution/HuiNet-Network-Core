import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { createLocalHub } from '../LocalHub';
import type { HuiNetPaths } from '../../paths';

function tmpPaths(): HuiNetPaths {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'huinet-infra-'));
  const contextDir = path.join(root, 'context');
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
  p: string,
  init?: RequestInit & { json?: unknown }
): Promise<{ status: number; body: T }> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(init?.headers as Record<string, string>),
  };
  let body: string | undefined;
  if (init?.json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(init.json);
  }
  const res = await fetch(`${base}${p}`, { ...init, headers, body });
  const text = await res.text();
  return { status: res.status, body: text ? (JSON.parse(text) as T) : ({} as T) };
}

describe('infra HTTP (register / lease / ledger / deliver wake)', () => {
  it('register → lease conflict → deliver wake schema → ledger', async () => {
    const paths = tmpPaths();
    const httpPort = await freePort();
    const wsPort = await freePort();
    const hub = createLocalHub({
      paths,
      config: { host: '127.0.0.1', httpPort, wsPort, version: '1.1.0-test' },
    });
    await hub.start();
    const base = `http://127.0.0.1:${httpPort}`;
    const project = fs.mkdtempSync(path.join(os.tmpdir(), 'huinet-infra-proj-'));
    fs.writeFileSync(path.join(project, 'package.json'), '{}');

    try {
      const reg = await httpJson(base, '/api/v1/register', {
        method: 'POST',
        json: {
          agentId: 'demo-coder',
          projectPath: project,
          harness: 'demo',
        },
      });
      expect(reg.status).toBe(200);

      const lease1 = await httpJson<{ ok: boolean }>(base, '/api/v1/lease', {
        method: 'POST',
        json: { agentId: 'demo-coder', projectPath: project },
      });
      expect(lease1.status).toBe(200);
      expect(lease1.body.ok).toBe(true);

      const lease2 = await httpJson(base, '/api/v1/lease', {
        method: 'POST',
        json: { agentId: 'demo-researcher', projectPath: project },
      });
      expect(lease2.status).toBe(409);

      await httpJson(base, '/api/demo/seed', {
        method: 'POST',
        json: { open: true },
      });

      await httpJson(base, '/api/v1/lease/release', {
        method: 'POST',
        json: { agentId: 'demo-coder', projectPath: project },
      });

      const del = await httpJson<{
        ok: boolean;
        a2aTask?: { id: string };
        lastMile: Array<{ wakeFile: string }>;
      }>(base, '/api/deliver', {
        method: 'POST',
        json: {
          to: 'demo-coder',
          text: 'infra handoff',
          from: 'test',
          changed: ['README.md'],
          verified: ['unit'],
          risk: ['none'],
          next: ['ship'],
          allowBusy: true,
        },
      });
      expect(del.status).toBe(200);
      expect(del.body.ok).toBe(true);
      expect(del.body.a2aTask?.id).toBeTruthy();

      const wakePath = del.body.lastMile[0].wakeFile;
      await new Promise((r) => setTimeout(r, 80));
      expect(fs.existsSync(wakePath)).toBe(true);
      const wake = fs.readFileSync(wakePath, 'utf-8');
      expect(wake).toContain('schema: 1');
      expect(wake).toContain('README.md');

      const led = await httpJson<{ events: Array<{ kind: string }> }>(
        base,
        '/api/v1/ledger?limit=20'
      );
      expect(led.status).toBe(200);
      const kinds = led.body.events.map((e) => e.kind);
      expect(kinds).toContain('register');
      expect(kinds).toContain('deliver');
    } finally {
      await hub.stop();
    }
  });
});
