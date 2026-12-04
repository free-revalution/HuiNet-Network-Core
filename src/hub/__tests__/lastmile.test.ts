import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { deliverLastMile } from '../lastmile';
import type { HuiNetPaths } from '../../paths';

function tmpPaths(): HuiNetPaths {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'huinet-lm-'));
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

describe('lastmile', () => {
  it('writes hub inbox + WAKE and project .huinet drop', () => {
    const paths = tmpPaths();
    const project = fs.mkdtempSync(path.join(os.tmpdir(), 'huinet-proj-'));
    fs.writeFileSync(path.join(project, 'package.json'), '{}');
    const results = deliverLastMile(
      paths,
      {
        id: 'msg-1',
        from: 'cli',
        to: 'cursor',
        type: 'chat',
        payload: { text: 'last-mile ping' },
        tokens: 3,
        timestamp: Date.now(),
      },
      [{ agentId: 'cursor', projectPath: project }]
    );
    expect(results).toHaveLength(1);
    expect(results[0].ok).toBe(true);
    expect(fs.existsSync(results[0].hubInbox)).toBe(true);
    expect(fs.existsSync(results[0].wakeFile)).toBe(true);
    expect(results[0].projectInbox).toBeTruthy();
    expect(fs.existsSync(results[0].projectInbox!)).toBe(true);
    expect(
      fs.existsSync(path.join(project, '.huinet', 'INCOMING.md'))
    ).toBe(true);
    const wake = fs.readFileSync(results[0].wakeFile, 'utf-8');
    expect(wake).toContain('schema: 1');
    expect(wake).toContain('## Next');
    const body = fs.readFileSync(results[0].hubInbox, 'utf-8');
    expect(body).toContain('last-mile ping');
  });
});
