/**
 * Read a local agent conversation transcript into UI-friendly turns.
 */

import * as fs from 'fs';
import type { DiscoveredAgent } from './types';

export type TranscriptTurn = {
  role: 'user' | 'assistant' | 'system' | 'tool' | 'other';
  text: string;
  at?: number;
};

export type TranscriptSnapshot = {
  agentId: string;
  path?: string;
  turns: TranscriptTurn[];
  truncated: boolean;
};

function stripTags(s: string): string {
  return s
    .replace(/<timestamp>[\s\S]*?<\/timestamp>/gi, '')
    .replace(/<\/?user_query>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function textFromContent(content: unknown): string {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  const parts: string[] = [];
  for (const part of content) {
    if (!part || typeof part !== 'object') continue;
    const p = part as { type?: string; text?: string; name?: string };
    if (typeof p.text === 'string') parts.push(p.text);
    else if (p.type === 'tool_use' && p.name) parts.push(`[tool] ${p.name}`);
  }
  return parts.join('\n');
}

function pushTurn(
  out: TranscriptTurn[],
  role: TranscriptTurn['role'],
  text: string,
  at?: number
) {
  const cleaned = stripTags(text);
  if (!cleaned) return;
  const last = out[out.length - 1];
  if (last && last.role === role && last.text === cleaned) return;
  out.push({ role, text: cleaned.slice(0, 4000), at });
}

function parseCursorLine(row: Record<string, unknown>, out: TranscriptTurn[]) {
  const roleRaw = String(row.role || '').toLowerCase();
  const message = (row.message || row) as Record<string, unknown>;
  const content = message.content ?? row.content;
  const text = textFromContent(content);
  if (!text) return;
  const role: TranscriptTurn['role'] =
    roleRaw === 'user' || roleRaw === 'assistant' || roleRaw === 'system'
      ? roleRaw
      : roleRaw.includes('tool')
        ? 'tool'
        : 'other';
  pushTurn(out, role, text);
}

function parseClaudeLine(row: Record<string, unknown>, out: TranscriptTurn[]) {
  const type = String(row.type || '');
  if (type === 'queue-operation') return;
  const message = row.message as Record<string, unknown> | undefined;
  if (!message) return;
  const roleRaw = String(message.role || type || '').toLowerCase();
  const text = textFromContent(message.content);
  if (!text) return;
  let role: TranscriptTurn['role'] = 'other';
  if (roleRaw === 'user' || type === 'user') role = 'user';
  else if (roleRaw === 'assistant' || type === 'assistant') role = 'assistant';
  else if (roleRaw === 'system') role = 'system';
  const at = row.timestamp
    ? Date.parse(String(row.timestamp)) || undefined
    : undefined;
  pushTurn(out, role, text, Number.isFinite(at) ? at : undefined);
}

export function resolveTranscriptPath(agent: DiscoveredAgent): string | null {
  if (agent.transcriptPath && fs.existsSync(agent.transcriptPath)) {
    return agent.transcriptPath;
  }
  if (agent.kind === 'session' && agent.sessionDir && agent.sessionId) {
    const candidates = [
      `${agent.sessionDir}/${agent.sessionId}.jsonl`,
      `${agent.sessionDir}/${agent.sessionId}/${agent.sessionId}.jsonl`,
    ];
    for (const c of candidates) {
      if (fs.existsSync(c)) return c;
    }
  }
  return null;
}

export function readTranscript(
  agent: DiscoveredAgent,
  options?: { limit?: number; maxBytes?: number }
): TranscriptSnapshot {
  const limit = options?.limit ?? 80;
  const maxBytes = options?.maxBytes ?? 1_500_000;
  const file = resolveTranscriptPath(agent);
  if (!file) {
    return { agentId: agent.id, turns: [], truncated: false };
  }

  let raw = '';
  try {
    const st = fs.statSync(file);
    if (st.size > maxBytes) {
      const fd = fs.openSync(file, 'r');
      try {
        const buf = Buffer.alloc(maxBytes);
        const start = Math.max(0, st.size - maxBytes);
        const n = fs.readSync(fd, buf, 0, maxBytes, start);
        raw = buf.slice(0, n).toString('utf-8');
        // drop partial first line
        const nl = raw.indexOf('\n');
        if (nl >= 0) raw = raw.slice(nl + 1);
      } finally {
        fs.closeSync(fd);
      }
    } else {
      raw = fs.readFileSync(file, 'utf-8');
    }
  } catch {
    return { agentId: agent.id, path: file, turns: [], truncated: false };
  }

  const turns: TranscriptTurn[] = [];
  const parent = agent.parentId || '';
  for (const line of raw.split('\n')) {
    if (!line.trim()) continue;
    try {
      const row = JSON.parse(line) as Record<string, unknown>;
      if (parent === 'cursor' || 'role' in row) parseCursorLine(row, turns);
      else parseClaudeLine(row, turns);
    } catch {
      // skip bad lines
    }
  }

  const truncated = turns.length > limit;
  return {
    agentId: agent.id,
    path: file,
    turns: turns.slice(-limit),
    truncated,
  };
}
