import * as http from 'http';
import { egressDeliver, fetchRemoteAgentCard } from '../egress';

describe('A2A HTTP egress (P5)', () => {
  it('forwards deliver to a remote hub-compatible endpoint', async () => {
    let received: unknown;
    const server = http.createServer((req, res) => {
      if (req.url === '/api/deliver' && req.method === 'POST') {
        const chunks: Buffer[] = [];
        req.on('data', (c) => chunks.push(c));
        req.on('end', () => {
          received = JSON.parse(Buffer.concat(chunks).toString('utf-8'));
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, echoed: true }));
        });
        return;
      }
      if (req.url === '/.well-known/agent-card.json') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ name: 'Remote', url: 'http://127.0.0.1' }));
        return;
      }
      res.writeHead(404);
      res.end();
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('no port');
    const base = `http://127.0.0.1:${addr.port}`;

    try {
      const result = await egressDeliver(
        { baseUrl: base, timeoutMs: 5000 },
        {
          to: 'remote-agent',
          text: 'cross-host ping',
          from: 'local-cli',
          changed: ['egress.ts'],
        }
      );
      expect(result.ok).toBe(true);
      expect(result.status).toBe(200);
      expect(result.a2aTask.status.state).toBe('submitted');
      expect(received).toMatchObject({
        to: 'remote-agent',
        text: 'cross-host ping',
        from: 'local-cli',
      });

      const card = await fetchRemoteAgentCard(`${base}/.well-known/agent-card.json`);
      expect(card.ok).toBe(true);
      expect(card.card?.name).toBe('Remote');
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
  });

  it('returns error on unreachable host', async () => {
    const result = await egressDeliver(
      { baseUrl: 'http://127.0.0.1:1', timeoutMs: 500 },
      { to: 'x', text: 'nope' }
    );
    expect(result.ok).toBe(false);
    expect(result.error).toBeTruthy();
  });
});
