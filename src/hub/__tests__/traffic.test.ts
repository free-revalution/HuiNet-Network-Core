import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  classifyTopology,
  createTrafficLedger,
} from '../traffic';
import type { HuiNetPaths } from '../../paths';
import type { BusMessage } from '../bus';

function tmpPaths(): HuiNetPaths {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'huinet-traf-'));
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

function msg(partial: Partial<BusMessage> & Pick<BusMessage, 'to'>): BusMessage {
  return {
    id: partial.id || `m-${Math.random().toString(36).slice(2, 6)}`,
    from: partial.from || 'a',
    to: partial.to,
    type: partial.type || 'chat',
    payload: partial.payload || { text: 'hello world!!!!' },
    tokens: partial.tokens ?? 4,
    timestamp: Date.now(),
  };
}

describe('traffic ledger', () => {
  it('classifies topologies', () => {
    expect(classifyTopology('cursor')).toBe('unicast');
    expect(classifyTopology('*')).toBe('broadcast');
    expect(classifyTopology(['a', 'b'])).toBe('fanout');
  });

  it('aggregates hop tokens and fanout summaries without double-counting totals', () => {
    const paths = tmpPaths();
    const ledger = createTrafficLedger(paths);
    const m1 = msg({ to: 'demo-coder', tokens: 10 });
    const m2 = msg({ to: 'demo-researcher', tokens: 20 });
    ledger.recordBusMessage(m1);
    ledger.recordBusMessage(m2);
    ledger.recordFanout({
      from: 'cli',
      peers: ['demo-coder', 'demo-researcher'],
      messages: [m1, m2],
    });
    const report = ledger.report();
    expect(report.totals.tokens).toBe(30);
    expect(report.byTopology.find((b) => b.topology === 'unicast')?.events).toBe(
      2
    );
    expect(report.byTopology.find((b) => b.topology === 'fanout')?.events).toBe(
      1
    );
    expect(report.byTopology.find((b) => b.topology === 'fanout')?.tokens).toBe(
      30
    );
  });
});
