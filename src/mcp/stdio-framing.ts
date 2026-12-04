/**
 * MCP stdio transport helpers.
 * Spec clients use LSP-style Content-Length framing; older HuiNet callers used NDJSON.
 */

export interface JsonRpcReq {
  jsonrpc: string;
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

/** Drain zero or more JSON-RPC messages from a stdin buffer. */
export function drainMcpBuffer(buf: string): {
  rest: string;
  messages: JsonRpcReq[];
  framed: boolean;
} {
  const messages: JsonRpcReq[] = [];
  let framed = false;
  let rest = buf;

  while (rest.length > 0) {
    if (
      /^Content-Length:/i.test(rest) ||
      rest.startsWith('\r') ||
      rest.startsWith('\n')
    ) {
      if (rest.startsWith('\r\n')) {
        rest = rest.slice(2);
        continue;
      }
      if (rest.startsWith('\n')) {
        rest = rest.slice(1);
        continue;
      }
      if (!/^Content-Length:/i.test(rest)) {
        break;
      }
      const headerEnd = rest.indexOf('\r\n\r\n');
      if (headerEnd < 0) break;
      const header = rest.slice(0, headerEnd);
      const match = /Content-Length:\s*(\d+)/i.exec(header);
      if (!match) {
        rest = rest.slice(headerEnd + 4);
        continue;
      }
      const len = Number(match[1]);
      const start = headerEnd + 4;
      if (rest.length < start + len) break;
      const raw = rest.slice(start, start + len);
      rest = rest.slice(start + len);
      framed = true;
      messages.push(JSON.parse(raw) as JsonRpcReq);
      continue;
    }

    const idx = rest.indexOf('\n');
    if (idx < 0) break;
    const line = rest.slice(0, idx).trim();
    rest = rest.slice(idx + 1);
    if (!line) continue;
    messages.push(JSON.parse(line) as JsonRpcReq);
  }

  return { rest, messages, framed };
}

export function encodeMcpMessage(
  msg: unknown,
  contentLength: boolean
): Buffer {
  const body = JSON.stringify(msg);
  if (!contentLength) {
    return Buffer.from(body + '\n', 'utf-8');
  }
  const payload = Buffer.from(body, 'utf-8');
  return Buffer.concat([
    Buffer.from(`Content-Length: ${payload.byteLength}\r\n\r\n`, 'utf-8'),
    payload,
  ]);
}
