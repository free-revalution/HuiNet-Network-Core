/**
 * Agent Cards — capability discovery for the local fabric
 * (aligned with Google A2A Agent Card idea, local-only).
 */

export interface CardAgent {
  id: string;
  name: string;
  presence: string;
  version?: string;
  capabilities?: string[];
  a2aOpen: boolean;
  mcpWired: boolean;
  wsConnected?: boolean;
}

export interface AgentCard {
  name: string;
  description: string;
  version?: string;
  url: string;
  /** HuiNet local network protocol id */
  protocol: 'huinet-local-a2a';
  /** Soft alignment with Google A2A Agent Card protocolVersion */
  protocolVersion: string;
  /** Declares compatibility target (not a full A2A wire implementation) */
  a2aCompatible: boolean;
  preferredTransport: 'ws' | 'mcp' | 'http';
  defaultInputModes: string[];
  defaultOutputModes: string[];
  skills: Array<{
    id: string;
    name: string;
    description: string;
    tags?: string[];
  }>;
  capabilities: {
    streaming: boolean;
    pushNotifications: boolean;
    mailbox: boolean;
    tasks: boolean;
    lastMile: boolean;
  };
  provider: {
    organization: string;
    url: string;
  };
  agentId: string;
  a2aOpen: boolean;
  wsConnected: boolean;
  mcpWired: boolean;
  presence: string;
}

const SKILL_HINTS: Record<string, Array<AgentCard['skills'][0]>> = {
  'claude-code': [
    {
      id: 'code',
      name: 'Software engineering',
      description: 'Edit, test, and reason about codebases in the terminal',
      tags: ['code', 'cli'],
    },
  ],
  cursor: [
    {
      id: 'ide',
      name: 'IDE pair programming',
      description: 'Edit projects inside Cursor with MCP tools',
      tags: ['ide', 'mcp'],
    },
  ],
  codex: [
    {
      id: 'codex',
      name: 'Codex agent',
      description: 'OpenAI Codex CLI coding sessions',
      tags: ['code', 'cli'],
    },
  ],
  gemini: [
    {
      id: 'gemini',
      name: 'Gemini CLI',
      description: 'Google Gemini command-line agent',
      tags: ['cli'],
    },
  ],
  copilot: [
    {
      id: 'copilot',
      name: 'GitHub Copilot',
      description: 'Inline and chat coding assistance',
      tags: ['ide'],
    },
  ],
  'demo-researcher': [
    {
      id: 'research',
      name: 'Demo research peer',
      description: 'Synthetic peer for cold-start / Show HN demos',
      tags: ['mcp', 'research'],
    },
  ],
  'demo-coder': [
    {
      id: 'code',
      name: 'Demo coding peer',
      description: 'Synthetic peer for cold-start / Show HN demos',
      tags: ['mcp', 'cli', 'code'],
    },
  ],
  'demo-ops': [
    {
      id: 'ops',
      name: 'Demo ops peer',
      description: 'Synthetic peer for cold-start / Show HN demos',
      tags: ['cli'],
    },
  ],
};

export function buildAgentCard(
  agent: CardAgent,
  hub: { httpUrl: string; wsUrl: string }
): AgentCard {
  const caps = agent.capabilities || [];
  const skills =
    SKILL_HINTS[agent.id] ||
    caps.map((c) => ({
      id: c,
      name: c,
      description: `Reported capability: ${c}`,
      tags: [c],
    }));

  const preferred: AgentCard['preferredTransport'] = agent.mcpWired
    ? 'mcp'
    : agent.wsConnected
      ? 'ws'
      : 'http';

  return {
    name: agent.name,
    description: `${agent.name} on the HuiNet local A2A network plane (${agent.presence})`,
    version: agent.version,
    url: hub.httpUrl,
    protocol: 'huinet-local-a2a',
    protocolVersion: '0.2.0',
    a2aCompatible: true,
    preferredTransport: preferred,
    defaultInputModes: ['text/plain', 'application/json'],
    defaultOutputModes: ['text/plain', 'application/json'],
    skills:
      skills.length > 0
        ? skills
        : [
            {
              id: 'peer',
              name: 'Network peer',
              description: 'Receives and sends messages on the local network bus',
              tags: ['a2a', 'network'],
            },
          ],
    capabilities: {
      streaming: false,
      pushNotifications: Boolean(agent.wsConnected),
      mailbox: true,
      tasks: true,
      lastMile: true,
    },
    provider: {
      organization: 'HuiNet Local Hub',
      url: hub.httpUrl,
    },
    agentId: agent.id,
    a2aOpen: agent.a2aOpen,
    wsConnected: Boolean(agent.wsConnected),
    mcpWired: agent.mcpWired,
    presence: agent.presence,
  };
}

/** Soft A2A Agent Card checks for local cards (subset conformance). */
export function assertAgentCardShape(card: AgentCard): string[] {
  const errors: string[] = [];
  if (!card.name) errors.push('name required');
  if (!card.url) errors.push('url required');
  if (!card.agentId) errors.push('agentId required');
  if (!card.protocol) errors.push('protocol required');
  if (!card.protocolVersion) errors.push('protocolVersion required');
  if (!Array.isArray(card.defaultInputModes) || !card.defaultInputModes.length) {
    errors.push('defaultInputModes required');
  }
  if (!Array.isArray(card.skills) || card.skills.length === 0) {
    errors.push('skills[] required');
  } else {
    for (const s of card.skills) {
      if (!s.id || !s.name) errors.push(`skill missing id/name: ${s.id}`);
    }
  }
  if (!card.capabilities || typeof card.capabilities.mailbox !== 'boolean') {
    errors.push('capabilities.mailbox required');
  }
  if (card.capabilities && typeof card.capabilities.lastMile !== 'boolean') {
    errors.push('capabilities.lastMile required');
  }
  if (!card.preferredTransport) errors.push('preferredTransport required');
  return errors;
}

export function buildHubCard(hub: {
  httpUrl: string;
  wsUrl: string;
  agents: CardAgent[];
}): Record<string, unknown> {
  const open = hub.agents.filter((a) => a.a2aOpen);
  return {
    name: 'HuiNet Local Hub',
    description:
      'Local A2A network runtime — discovery, intent routing, delivery, traffic ledger, shared plane (MCP is the access adapter, not the network)',
    url: hub.httpUrl,
    documentationUrl: `${hub.httpUrl}/`,
    protocol: 'huinet-local-a2a',
    protocolVersion: '0.2.0',
    a2aCompatible: true,
    version: '1.1.0',
    preferredTransport: 'ws',
    defaultInputModes: ['text/plain', 'application/json'],
    defaultOutputModes: ['text/plain', 'application/json'],
    additionalInterfaces: [
      { url: hub.wsUrl, transport: 'websocket-jsonrpc' },
      { url: `${hub.httpUrl}/api`, transport: 'http' },
      { url: 'stdio', transport: 'mcp', role: 'access-adapter' },
      {
        url: `${hub.httpUrl}/.well-known/agent-descriptions`,
        transport: 'anp-discovery',
      },
      {
        url: `${hub.httpUrl}/.well-known/huinet/agents`,
        transport: 'directory',
      },
    ],
    skills: [
      {
        id: 'discover',
        name: 'Agent discovery',
        description: 'Scan and list local AI agents',
        tags: ['anp', 'a2a'],
      },
      {
        id: 'intent',
        name: 'IntentDocs',
        description: 'Publish and circulate task intent objects',
        tags: ['a2a'],
      },
      {
        id: 'mailbox',
        name: 'Mailbox',
        description: 'Durable per-agent inbox for MCP clients',
        tags: ['delivery'],
      },
      {
        id: 'lastmile',
        name: 'Last-mile drop',
        description:
          'Land messages in ~/.huinet/lastmile and project .huinet/ for harness visibility',
        tags: ['delivery'],
      },
      {
        id: 'traffic',
        name: 'Traffic ledger',
        description: 'Topology-class hops and induced token estimates',
        tags: ['network'],
      },
      {
        id: 'plane',
        name: 'Shared Plane',
        description: 'Claims, evidence, and decisions across peers',
        tags: ['cognition'],
      },
      {
        id: 'context',
        name: 'Shared context',
        description: 'Import, search, pin, and migrate local memory',
        tags: ['cognition'],
      },
    ],
    peers: open.map((a) => ({
      id: a.id,
      name: a.name,
      card: `${hub.httpUrl}/api/agents/${encodeURIComponent(a.id)}/card`,
    })),
  };
}
