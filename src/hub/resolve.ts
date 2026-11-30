/**
 * Capability → candidate agents (local intent-to-locator discovery).
 */

import type { AgentCard } from './agent-card';
import { buildAgentCard } from './agent-card';

export type ResolveAgent = {
  id: string;
  name: string;
  presence: string;
  version?: string;
  capabilities?: string[];
  a2aOpen?: boolean;
  mcpWired?: boolean;
  wsConnected?: boolean;
  kind?: string;
  parentId?: string;
  project?: string;
  title?: string;
};

export type ResolveHit = {
  agentId: string;
  name: string;
  score: number;
  reasons: string[];
  card: AgentCard;
};

function haystack(agent: ResolveAgent, card: AgentCard): string {
  return [
    agent.id,
    agent.name,
    agent.parentId,
    agent.project,
    agent.title,
    ...(agent.capabilities || []),
    ...card.skills.flatMap((s) => [s.id, s.name, ...(s.tags || [])]),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

function dedupeSkills(
  skills: AgentCard['skills']
): AgentCard['skills'] {
  const seen = new Set<string>();
  const out: AgentCard['skills'] = [];
  for (const s of skills) {
    const key = `${s.id}|${(s.tags || []).join(',')}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out;
}

export function resolveCapability(
  agents: ResolveAgent[],
  hub: { httpUrl: string; wsUrl: string },
  query: {
    capability?: string;
    capabilities?: string[];
    project?: string;
    openOnly?: boolean;
    /** Include session nodes (default false — deliver to peers, not every chat) */
    includeSessions?: boolean;
  }
): ResolveHit[] {
  const tags = [
    ...(query.capabilities || []),
    ...(query.capability ? [query.capability] : []),
  ]
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

  const project = query.project?.trim().toLowerCase();
  const includeSessions = query.includeSessions === true;
  const hits: ResolveHit[] = [];

  for (const agent of agents) {
    if (query.openOnly && !agent.a2aOpen) continue;
    if (!includeSessions && agent.kind === 'session') continue;
    const card = buildAgentCard(
      {
        id: agent.parentId && agent.kind === 'session' ? agent.parentId : agent.id,
        name: agent.name,
        presence: agent.presence,
        version: agent.version,
        capabilities: agent.capabilities,
        a2aOpen: Boolean(agent.a2aOpen),
        mcpWired: Boolean(agent.mcpWired),
        wsConnected: agent.wsConnected,
      },
      hub
    );
    // Prefer parent skill hints for session nodes
    if (agent.parentId && agent.kind === 'session') {
      const parentCard = buildAgentCard(
        {
          id: agent.parentId,
          name: agent.parentId,
          presence: agent.presence,
          a2aOpen: Boolean(agent.a2aOpen),
          mcpWired: Boolean(agent.mcpWired),
          wsConnected: agent.wsConnected,
        },
        hub
      );
      card.skills = dedupeSkills([...parentCard.skills, ...card.skills]);
    }

    const text = haystack(agent, card);
    const reasons: string[] = [];
    let score = 0;

    if (!tags.length) {
      score += agent.a2aOpen ? 2 : 0;
      score += agent.wsConnected ? 1 : 0;
      if (agent.a2aOpen) reasons.push('on-network');
    } else {
      for (const tag of tags) {
        if (text.includes(tag)) {
          score += 3;
          reasons.push(`capability:${tag}`);
        }
      }
      if (!reasons.length) continue;
    }

    if (project) {
      if ((agent.project || '').toLowerCase().includes(project)) {
        score += 2;
        reasons.push(`project:${project}`);
      }
    }

    if (agent.a2aOpen) score += 1;
    if (agent.wsConnected) score += 1;
    // Prefer durable peers over chat sessions when both are included
    if (agent.kind === 'session') score -= 1;

    hits.push({
      agentId: agent.id,
      name: agent.title || agent.name,
      score,
      reasons,
      card,
    });
  }

  return hits.sort((a, b) => b.score - a.score || a.agentId.localeCompare(b.agentId));
}
