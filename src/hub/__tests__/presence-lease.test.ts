import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { createPresenceStore } from '../presence';
import type { HuiNetPaths } from '../../paths';

function tmpPaths(): HuiNetPaths {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'huinet-pres-'));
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

describe('presence + lease', () => {
  it('registers, heartbeats, and enforces single-writer lease', () => {
    const paths = tmpPaths();
    const store = createPresenceStore(paths);
    const project = fs.mkdtempSync(path.join(os.tmpdir(), 'huinet-wt-'));

    store.register({ agentId: 'cursor', projectPath: project, harness: 'cursor' });
    store.register({ agentId: 'claude-code', projectPath: project, harness: 'claude-code' });

    const a = store.acquireLease({
      agentId: 'cursor',
      projectPath: project,
      reason: 'edit',
    });
    expect(a.ok).toBe(true);

    const b = store.acquireLease({
      agentId: 'claude-code',
      projectPath: project,
    });
    expect(b.ok).toBe(false);
    if (!b.ok) expect(b.holder?.agentId).toBe('cursor');

    const gate = store.shouldBlockDeliver('cursor');
    expect(gate.block).toBe(true);

    store.releaseLease({ agentId: 'cursor', projectPath: project });
    expect(store.shouldBlockDeliver('cursor').block).toBe(false);

    const c = store.acquireLease({
      agentId: 'claude-code',
      projectPath: project,
    });
    expect(c.ok).toBe(true);
  });
});
