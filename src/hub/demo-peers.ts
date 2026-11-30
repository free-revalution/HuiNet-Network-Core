/**
 * Zero-dependency demo peers for cold-start / Show HN walks.
 * Persisted under ~/.huinet/demo-peers.json and merged after every scan.
 */

import * as fs from 'fs';
import * as path from 'path';
import type { DiscoveredAgent } from '../inventory/types';
import type { HuiNetPaths } from '../paths';
import { ensureHuiNetDirs } from '../paths';

export const DEMO_PEER_PREFIX = 'demo-';

export type DemoPeersFile = {
  version: 1;
  seededAt: number;
  agents: DiscoveredAgent[];
};

export function demoPeersPath(paths: HuiNetPaths): string {
  return path.join(paths.root, 'demo-peers.json');
}

export function buildDemoPeers(now = Date.now()): DiscoveredAgent[] {
  return [
    {
      id: 'demo-researcher',
      name: 'Demo Researcher',
      presence: 'running',
      capabilities: ['mcp', 'skills'],
      signals: ['demo'],
      scannedAt: now,
      kind: 'runtime',
      manual: true,
    },
    {
      id: 'demo-coder',
      name: 'Demo Coder',
      presence: 'running',
      capabilities: ['mcp', 'cli', 'skills'],
      signals: ['demo'],
      scannedAt: now,
      kind: 'runtime',
      manual: true,
    },
    {
      id: 'demo-ops',
      name: 'Demo Ops',
      presence: 'installed',
      capabilities: ['cli'],
      signals: ['demo'],
      scannedAt: now,
      kind: 'runtime',
      manual: true,
    },
  ];
}

export function loadDemoPeers(paths: HuiNetPaths): DiscoveredAgent[] {
  try {
    const raw = fs.readFileSync(demoPeersPath(paths), 'utf-8');
    const data = JSON.parse(raw) as DemoPeersFile;
    return Array.isArray(data.agents) ? data.agents : [];
  } catch {
    return [];
  }
}

export function saveDemoPeers(
  agents: DiscoveredAgent[],
  paths: HuiNetPaths
): DemoPeersFile {
  ensureHuiNetDirs(paths);
  const file: DemoPeersFile = {
    version: 1,
    seededAt: Date.now(),
    agents,
  };
  fs.writeFileSync(demoPeersPath(paths), JSON.stringify(file, null, 2), 'utf-8');
  return file;
}

export function clearDemoPeers(paths: HuiNetPaths): void {
  try {
    const p = demoPeersPath(paths);
    if (fs.existsSync(p)) fs.unlinkSync(p);
  } catch {
    // ignore
  }
}

/** Merge scan results with persisted demo peers (demo ids win on collision). */
export function mergeInventoryWithDemo(
  scanned: DiscoveredAgent[],
  demos: DiscoveredAgent[]
): DiscoveredAgent[] {
  if (!demos.length) return scanned;
  const demoIds = new Set(demos.map((a) => a.id));
  return [...scanned.filter((a) => !demoIds.has(a.id)), ...demos];
}

export function isDemoPeerId(id: string): boolean {
  return id.startsWith(DEMO_PEER_PREFIX);
}
