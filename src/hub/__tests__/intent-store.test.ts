import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { createIntentStore, INTENT_SCHEMA_VERSION } from '../intent-store';
import type { HuiNetPaths } from '../../paths';

function tmpPaths(): HuiNetPaths {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'huinet-intent-'));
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

describe('IntentStore', () => {
  it('creates IntentDocs with schemaVersion', () => {
    const store = createIntentStore(tmpPaths());
    const doc = store.create({
      goal: 'Ship network waist',
      capabilities: ['code'],
    });
    expect(doc.schemaVersion).toBe(INTENT_SCHEMA_VERSION);
    expect(doc.status).toBe('open');
    expect(store.list()).toHaveLength(1);
  });

  it('imports JSONL-shaped rows', () => {
    const store = createIntentStore(tmpPaths());
    const { imported, skipped } = store.importMany([
      { goal: 'A', capabilities: ['mcp'] },
      { goal: '' },
      { goal: 'B' },
    ]);
    expect(imported).toHaveLength(2);
    expect(skipped).toBe(1);
  });
});
