import { assertAgentCardShape, buildAgentCard, buildHubCard } from '../agent-card';

describe('Agent Card conformance (local A2A subset)', () => {
  const hub = {
    httpUrl: 'http://127.0.0.1:19527',
    wsUrl: 'ws://127.0.0.1:19528',
  };

  it('builds a card with required fields for a runtime agent', () => {
    const card = buildAgentCard(
      {
        id: 'cursor',
        name: 'Cursor',
        presence: 'running',
        capabilities: ['mcp', 'ide'],
        a2aOpen: true,
        mcpWired: true,
        wsConnected: false,
      },
      hub
    );
    expect(assertAgentCardShape(card)).toEqual([]);
    expect(card.protocol).toBe('huinet-local-a2a');
    expect(card.skills.length).toBeGreaterThan(0);
    expect(card.capabilities.mailbox).toBe(true);
    expect(card.capabilities.lastMile).toBe(true);
    expect(card.protocolVersion).toBeTruthy();
    expect(card.a2aCompatible).toBe(true);
    expect(card.preferredTransport).toBe('mcp');
  });

  it('flags incomplete cards', () => {
    const bad = buildAgentCard(
      {
        id: 'x',
        name: 'X',
        presence: 'installed',
        a2aOpen: false,
        mcpWired: false,
      },
      hub
    );
    // mutate to break
    (bad as { name: string }).name = '';
    const errors = assertAgentCardShape(bad);
    expect(errors.some((e) => e.includes('name'))).toBe(true);
  });

  it('hub card advertises network skills and ANP discovery', () => {
    const card = buildHubCard({
      ...hub,
      agents: [
        {
          id: 'cursor',
          name: 'Cursor',
          presence: 'running',
          a2aOpen: true,
          mcpWired: true,
        },
      ],
    });
    expect(String(card.description)).toMatch(/A2A network/i);
    const skills = card.skills as Array<{ id: string }>;
    expect(skills.map((s) => s.id)).toEqual(
      expect.arrayContaining([
        'discover',
        'intent',
        'plane',
        'mailbox',
        'traffic',
        'lastmile',
      ])
    );
    const ifaces = card.additionalInterfaces as Array<{ transport: string }>;
    expect(ifaces.some((i) => i.transport === 'anp-discovery')).toBe(true);
  });
});
