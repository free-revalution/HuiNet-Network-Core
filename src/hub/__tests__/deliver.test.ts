import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { MessageBus } from '../bus';
import { AgentDirectory } from '../directory';
import { createIntentStore } from '../intent-store';
import { createTrafficLedger } from '../traffic';
import { deliverNetwork } from '../deliver';
import type { HuiNetPaths } from '../../paths';

function tmpPaths(): HuiNetPaths {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'huinet-deliver-'));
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

describe('deliverNetwork', () => {
  it('fanout deliver records traffic and last-mile paths', () => {
    const paths = tmpPaths();
    const directory = new AgentDirectory();
    const bus = new MessageBus(directory, paths);
    const traffic = createTrafficLedger(paths);
    const intents = createIntentStore(paths);

    bus.on('message', () => {
      // last-mile is hooked in LocalHub; here we only assert deliver result shape
    });

    const out = deliverNetwork(
      { paths, bus, traffic, intents },
      {
        to: ['demo-coder', 'demo-researcher'],
        text: 'fanout ping',
        from: 'test',
      }
    );
    expect('error' in out).toBe(false);
    if ('error' in out) return;
    expect(out.ok).toBe(true);
    expect(out.delivered).toBe(2);
    expect(out.topology).toBe('fanout');
    expect(out.lastMile).toHaveLength(2);
    expect(out.lastMile[0].wakeFile).toContain('lastmile');

    const report = traffic.report();
    expect(report.byTopology.find((b) => b.topology === 'fanout')?.events).toBe(
      1
    );
  });

  it('rejects empty targets', () => {
    const paths = tmpPaths();
    const directory = new AgentDirectory();
    const out = deliverNetwork(
      {
        paths,
        bus: new MessageBus(directory, paths),
        traffic: createTrafficLedger(paths),
        intents: createIntentStore(paths),
      },
      { to: [], text: 'x' }
    );
    expect(out).toEqual({ error: 'to and text|payload required' });
  });
});
