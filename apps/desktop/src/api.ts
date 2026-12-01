/** Empty = same-origin (Hub-served UI). Vite dev sets VITE_HUINET_HTTP. */
const API_BASE =
  import.meta.env.VITE_HUINET_HTTP ||
  (typeof window !== 'undefined' ? '' : 'http://127.0.0.1:19527');

async function request<T>(
  path: string,
  options?: RequestInit & { json?: unknown }
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options?.headers as Record<string, string>),
  };
  let body = options?.body;
  if (options?.json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.json);
  }
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers, body });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || res.statusText);
  }
  return res.json() as Promise<T>;
}

export interface Agent {
  id: string;
  name: string;
  presence: string;
  binaryPath?: string;
  version?: string;
  homeDir?: string;
  sessionDir?: string;
  capabilities?: string[];
  signals?: string[];
  online?: boolean;
  connected?: boolean;
  kind?: 'runtime' | 'session';
  parentId?: string;
  sessionId?: string;
  title?: string;
  project?: string;
  mtime?: number;
  transcriptPath?: string;
  a2aOpen?: boolean;
  mcpSupported?: boolean;
  mcpWired?: boolean;
  wsConnected?: boolean;
  unreadMail?: number;
  lastHeartbeat?: number;
}

export interface BusMessage {
  id: string;
  from: string;
  to: string;
  type: string;
  payload: unknown;
  tokens?: number;
  timestamp: number;
}

export interface BusSnapshot {
  messages: BusMessage[];
  tokenTotals?: Record<string, number>;
  tokenSum?: number;
}

export interface HubStatus {
  running: boolean;
  httpUrl: string;
  wsUrl: string;
  connectedAgents: number;
  inventoryCount: number;
  memoryCount: number;
  openTasks?: number;
  unreadMail?: number;
  pid?: number;
  openPeers?: number;
  intentCount?: number;
  planeCount?: number;
  startedAt?: number;
}

export interface DoctorResult {
  ok: boolean;
  checks: Array<{ name: string; pass: boolean; detail?: string }>;
}

export const api = {
  status: () => request<HubStatus>('/api/status'),
  doctor: () => request<DoctorResult>('/api/doctor'),
  agents: () => request<{ agents: Agent[] }>('/api/agents'),
  scan: () =>
    request<{ agents: Agent[] }>('/api/agents/scan', {
      method: 'POST',
      json: {},
    }),
  setA2aOpen: (agentId: string, open: boolean) =>
    request<{
      agent: Agent;
      message: string;
      wire?: { message: string; file: string };
    }>(`/api/agents/${encodeURIComponent(agentId)}/a2a`, {
      method: 'POST',
      json: { open },
    }),
  connectAll: () =>
    request<{
      wired: Array<{ target: string; message: string; file: string }>;
      opened: string[];
      agents: Agent[];
    }>('/api/agents/connect-all', { method: 'POST', json: {} }),
  disconnectAll: () =>
    request<{ closed: string[]; agents: Agent[] }>(
      '/api/agents/disconnect-all',
      { method: 'POST', json: {} }
    ),
  busMessages: () => request<BusSnapshot>('/api/bus/messages'),
  mcpConfig: () => request<Record<string, unknown>>('/api/mcp/config'),
  agentCard: (agentId: string) =>
    request<Record<string, unknown>>(
      `/api/agents/${encodeURIComponent(agentId)}/card`
    ),
  intents: (status?: string) =>
    request<{
      intents: Array<{
        id: string;
        goal: string;
        constraints: string[];
        successCriteria: string[];
        capabilities: string[];
        project?: string;
        from?: string;
        status: string;
        createdAt: number;
        updatedAt: number;
      }>;
    }>(
      status
        ? `/api/intent?status=${encodeURIComponent(status)}`
        : '/api/intent'
    ),
  publishIntent: (body: {
    goal: string;
    constraints?: string[];
    successCriteria?: string[];
    capabilities?: string[];
    project?: string;
    from?: string;
  }) =>
    request<{
      id: string;
      goal: string;
      status: string;
      capabilities: string[];
      createdAt: number;
    }>('/api/intent', { method: 'POST', json: body }),
  resolve: (query: {
    capability?: string;
    capabilities?: string;
    project?: string;
    openOnly?: boolean;
  }) => {
    const q = new URLSearchParams();
    if (query.capability) q.set('capability', query.capability);
    if (query.capabilities) q.set('capabilities', query.capabilities);
    if (query.project) q.set('project', query.project);
    if (query.openOnly === false) q.set('open', '0');
    const qs = q.toString();
    return request<{
      hits: Array<{
        agentId: string;
        name: string;
        score: number;
        reasons: string[];
      }>;
    }>(`/api/resolve${qs ? `?${qs}` : ''}`);
  },
  deliver: (body: {
    to: string | string[];
    text: string;
    intentId?: string;
    from?: string;
  }) =>
    request<{
      ok: boolean;
      delivered: number;
      peers: string[];
      topology?: string;
      lastMile?: Array<{ agentId: string; hubInbox: string; wakeFile: string }>;
    }>('/api/deliver', { method: 'POST', json: body }),
  plane: (query?: { kind?: string; intentId?: string; project?: string }) => {
    const q = new URLSearchParams();
    if (query?.kind) q.set('kind', query.kind);
    if (query?.intentId) q.set('intentId', query.intentId);
    if (query?.project) q.set('project', query.project);
    const qs = q.toString();
    return request<{
      entries: Array<{
        id: string;
        kind: string;
        text: string;
        intentId?: string;
        agentId?: string;
        project?: string;
        createdAt: number;
      }>;
    }>(`/api/plane${qs ? `?${qs}` : ''}`);
  },
  planePost: (body: {
    kind: 'claim' | 'evidence' | 'decision' | 'critique';
    text: string;
    intentId?: string;
    agentId?: string;
    project?: string;
  }) =>
    request<{
      id: string;
      kind: string;
      text: string;
      createdAt: number;
    }>('/api/plane', { method: 'POST', json: body }),
  traffic: (limit = 40) =>
    request<{
      generatedAt: number;
      totals: {
        events: number;
        hops: number;
        bytes: number;
        tokens: number;
      };
      byTopology: Array<{
        topology: string;
        events: number;
        hops: number;
        bytes: number;
        tokens: number;
        tokensPerEvent: number;
      }>;
      relativeToUnicast: Record<string, number | null>;
      recent: Array<{
        id: string;
        topology: string;
        from: string;
        to: string | string[];
        hops: number;
        tokens: number;
        bytes: number;
        type: string;
        at: number;
      }>;
    }>(`/api/traffic?limit=${limit}`),
  lastmile: (agentId: string) =>
    request<{
      agentId: string;
      dir: string;
      wake: string;
      inbox: string;
    }>(`/api/lastmile?agentId=${encodeURIComponent(agentId)}`),
};

export { API_BASE };
