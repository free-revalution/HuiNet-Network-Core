import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  buildDemoPeers,
  clearDemoPeers,
  loadDemoPeers,
  mergeInventoryWithDemo,
  saveDemoPeers,
} from '../demo-peers';
import type { HuiNetPaths } from '../../paths';
import type { DiscoveredAgent } from '../../inventory/types';

function tmpPaths(): HuiNetPaths {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'huinet-demo-'));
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

describe('demo-peers', () => {
  it('builds three synthetic peers with demo signals', () => {
    const peers = buildDemoPeers(1);
    expect(peers).toHaveLength(3);
    expect(peers.every((p) => p.signals.includes('demo'))).toBe(true);
    expect(peers.map((p) => p.id)).toEqual([
      'demo-researcher',
      'demo-coder',
      'demo-ops',
    ]);
  });

  it('persists and reloads demo peers', () => {
    const paths = tmpPaths();
    const peers = buildDemoPeers();
    saveDemoPeers(peers, paths);
    expect(loadDemoPeers(paths)).toHaveLength(3);
    clearDemoPeers(paths);
    expect(loadDemoPeers(paths)).toEqual([]);
  });

  it('merges demos without wiping scanned agents', () => {
    const scanned: DiscoveredAgent[] = [
      {
        id: 'cursor',
        name: 'Cursor',
        presence: 'running',
        capabilities: ['mcp'],
        signals: ['bin'],
        scannedAt: 1,
      },
      {
        id: 'demo-coder',
        name: 'Stale',
        presence: 'installed',
        capabilities: ['cli'],
        signals: ['old'],
        scannedAt: 1,
      },
    ];
    const demos = buildDemoPeers(2);
    const merged = mergeInventoryWithDemo(scanned, demos);
    expect(merged.find((a) => a.id === 'cursor')?.name).toBe('Cursor');
    expect(merged.find((a) => a.id === 'demo-coder')?.name).toBe('Demo Coder');
    expect(merged).toHaveLength(4);
  });
});
