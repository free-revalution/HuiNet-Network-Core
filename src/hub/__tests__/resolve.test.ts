import { resolveCapability } from '../resolve';

describe('resolveCapability', () => {
  const hub = {
    httpUrl: 'http://127.0.0.1:19527',
    wsUrl: 'ws://127.0.0.1:19528',
  };

  const agents = [
    {
      id: 'cursor',
      name: 'Cursor',
      presence: 'running',
      capabilities: ['mcp', 'ide'],
      a2aOpen: true,
      mcpWired: true,
      kind: 'runtime',
    },
    {
      id: 'cursor:session:1',
      name: 'Chat',
      title: 'Fix auth',
      presence: 'installed',
      parentId: 'cursor',
      project: 'HuiNet',
      capabilities: ['mcp', 'ide'],
      a2aOpen: true,
      mcpWired: true,
      kind: 'session',
    },
    {
      id: 'closed',
      name: 'Closed',
      presence: 'installed',
      capabilities: ['cli'],
      a2aOpen: false,
      mcpWired: false,
      kind: 'runtime',
    },
  ];

  it('filters to open peers by default and matches capability tags', () => {
    const hits = resolveCapability(agents, hub, {
      capability: 'mcp',
      openOnly: true,
    });
    expect(hits.every((h) => h.agentId !== 'closed')).toBe(true);
    expect(hits.some((h) => h.agentId === 'cursor')).toBe(true);
    expect(hits.every((h) => !h.agentId.includes(':session:'))).toBe(true);
    expect(hits[0].reasons.some((r) => r.startsWith('capability:'))).toBe(true);
  });

  it('includes session peers when includeSessions is set', () => {
    const hits = resolveCapability(agents, hub, {
      capabilities: ['mcp'],
      project: 'HuiNet',
      openOnly: true,
      includeSessions: true,
    });
    const session = hits.find((h) => h.agentId === 'cursor:session:1');
    expect(session).toBeTruthy();
    expect(session!.reasons).toContain('project:huinet');
    // Without a project filter, durable peers outrank sessions
    const plain = resolveCapability(agents, hub, {
      capabilities: ['mcp'],
      openOnly: true,
      includeSessions: true,
    });
    expect(plain[0].agentId).toBe('cursor');
  });
});
