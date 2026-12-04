/**
 * A2A-shaped wire objects for HuiNet local fabric.
 * Compatible enough to dual-write / egress later; not a full A2A HTTP server.
 * Spec reference: https://a2a-protocol.org/latest/specification/
 */

export type A2aPart =
  | { kind: 'text'; text: string }
  | { kind: 'data'; data: Record<string, unknown> }
  | { kind: 'file'; uri: string; mimeType?: string };

export interface A2aMessage {
  role: 'user' | 'agent';
  parts: A2aPart[];
  messageId?: string;
  contextId?: string;
  metadata?: Record<string, unknown>;
}

export type A2aTaskState =
  | 'submitted'
  | 'working'
  | 'input-required'
  | 'completed'
  | 'failed'
  | 'canceled'
  | 'rejected';

export interface A2aTask {
  id: string;
  contextId?: string;
  status: { state: A2aTaskState; message?: string; timestamp: string };
  history?: A2aMessage[];
  artifacts?: Array<{
    artifactId: string;
    name?: string;
    parts: A2aPart[];
  }>;
  metadata?: Record<string, unknown>;
}

export interface A2aAgentCardSlim {
  name: string;
  description?: string;
  url: string;
  version?: string;
  protocolVersion: string;
  preferredTransport?: string;
  skills?: Array<{
    id: string;
    name: string;
    description?: string;
    tags?: string[];
  }>;
  capabilities?: {
    streaming?: boolean;
    pushNotifications?: boolean;
  };
  /** HuiNet local extensions (ignored by strict A2A peers) */
  'x-huinet'?: {
    agentId: string;
    a2aOpen?: boolean;
    presence?: string;
    project?: string;
  };
}

export function textMessage(
  text: string,
  options?: { role?: 'user' | 'agent'; contextId?: string; messageId?: string }
): A2aMessage {
  return {
    role: options?.role || 'user',
    parts: [{ kind: 'text', text }],
    contextId: options?.contextId,
    messageId: options?.messageId,
  };
}

export function taskFromDeliver(input: {
  id: string;
  text: string;
  from: string;
  to: string | string[];
  contextId?: string;
  state?: A2aTaskState;
}): A2aTask {
  const now = new Date().toISOString();
  return {
    id: input.id,
    contextId: input.contextId,
    status: {
      state: input.state || 'submitted',
      timestamp: now,
      message: `deliver ${Array.isArray(input.to) ? input.to.join(',') : input.to}`,
    },
    history: [textMessage(input.text, { role: 'user', contextId: input.contextId })],
    metadata: {
      from: input.from,
      to: input.to,
      protocol: 'huinet-local-a2a',
    },
  };
}
