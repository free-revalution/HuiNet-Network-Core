import { drainMcpBuffer } from '../stdio-framing';

function frame(obj: unknown): string {
  const body = JSON.stringify(obj);
  return `Content-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`;
}

describe('MCP stdio framing', () => {
  it('parses Content-Length framed JSON-RPC (MCP/LSP style)', () => {
    const init = { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} };
    const list = { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} };
    const buf = frame(init) + frame(list);
    const { rest, messages, framed } = drainMcpBuffer(buf);
    expect(framed).toBe(true);
    expect(rest).toBe('');
    expect(messages).toHaveLength(2);
    expect(messages[0].method).toBe('initialize');
    expect(messages[1].method).toBe('tools/list');
  });

  it('parses legacy NDJSON lines', () => {
    const buf =
      '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}\n' +
      '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}\n';
    const { rest, messages, framed } = drainMcpBuffer(buf);
    expect(framed).toBe(false);
    expect(rest).toBe('');
    expect(messages.map((m) => m.method)).toEqual([
      'initialize',
      'tools/list',
    ]);
  });

  it('holds partial Content-Length frames until complete', () => {
    const full = frame({ jsonrpc: '2.0', id: 1, method: 'ping', params: {} });
    const partial = full.slice(0, 20);
    const held = drainMcpBuffer(partial);
    expect(held.messages).toHaveLength(0);
    expect(held.rest).toBe(partial);

    const done = drainMcpBuffer(partial + full.slice(20));
    expect(done.messages).toHaveLength(1);
    expect(done.messages[0].method).toBe('ping');
    expect(done.rest).toBe('');
  });
});
