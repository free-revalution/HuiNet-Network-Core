/**
 * Structured WAKE.md v1 — handoff note another harness can resume without the chat.
 * Schema fields match the demand signal: changed / verified / risk / next.
 */

export const WAKE_SCHEMA_VERSION = '1' as const;

export interface WakeDoc {
  schema: typeof WAKE_SCHEMA_VERSION;
  at: string;
  from: string;
  to: string;
  messageId: string;
  type: string;
  /** Short goal / why this wake exists */
  summary: string;
  /** What changed (files, configs, decisions) */
  changed: string[];
  /** What was verified (tests, checks) */
  verified: string[];
  /** Still risky / unknown */
  risk: string[];
  /** Suggested next action for the receiving agent */
  next: string[];
  /** Optional intent / task correlation */
  intentId?: string;
  taskId?: string;
  contextId?: string;
  /** Raw body text from the deliver */
  body?: string;
}

export function createWakeDoc(input: {
  from: string;
  to: string;
  messageId: string;
  type: string;
  summary: string;
  body?: string;
  changed?: string[];
  verified?: string[];
  risk?: string[];
  next?: string[];
  intentId?: string;
  taskId?: string;
  contextId?: string;
  at?: string;
}): WakeDoc {
  return {
    schema: WAKE_SCHEMA_VERSION,
    at: input.at || new Date().toISOString(),
    from: input.from,
    to: input.to,
    messageId: input.messageId,
    type: input.type,
    summary: input.summary,
    changed: input.changed || [],
    verified: input.verified || [],
    risk: input.risk || [],
    next: input.next || [],
    intentId: input.intentId,
    taskId: input.taskId,
    contextId: input.contextId,
    body: input.body,
  };
}

function listBlock(title: string, items: string[]): string[] {
  if (!items.length) return [`## ${title}`, ``, `_(none)_`, ``];
  return [`## ${title}`, ``, ...items.map((i) => `- ${i}`), ``];
}

/** Serialize WakeDoc to markdown (human + agent readable). */
export function formatWakeMarkdown(doc: WakeDoc): string {
  const meta = [
    `# HuiNet WAKE`,
    ``,
    `schema: ${doc.schema}`,
    `at: ${doc.at}`,
    `from: ${doc.from}`,
    `to: ${doc.to}`,
    `type: ${doc.type}`,
    `id: ${doc.messageId}`,
  ];
  if (doc.intentId) meta.push(`intentId: ${doc.intentId}`);
  if (doc.taskId) meta.push(`taskId: ${doc.taskId}`);
  if (doc.contextId) meta.push(`contextId: ${doc.contextId}`);
  meta.push(``, `## Summary`, ``, doc.summary, ``);
  meta.push(...listBlock('Changed', doc.changed));
  meta.push(...listBlock('Verified', doc.verified));
  meta.push(...listBlock('Risk', doc.risk));
  meta.push(...listBlock('Next', doc.next));
  if (doc.body) {
    meta.push(`## Body`, ``, doc.body, ``);
  }
  meta.push(
    `---`,
    `Resume: read this file, then \`huinet bus inbox ${doc.to}\` or MCP \`inbox_check\`.`,
    ``
  );
  return meta.join('\n');
}

/** Best-effort parse of WAKE.md written by formatWakeMarkdown. */
export function parseWakeDoc(markdown: string): WakeDoc | null {
  const get = (key: string): string | undefined => {
    const m = markdown.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'));
    return m?.[1]?.trim();
  };
  const section = (title: string): string[] => {
    const re = new RegExp(
      `## ${title}\\s*\\n([\\s\\S]*?)(?=\\n## |\\n---|$)`,
      'i'
    );
    const m = markdown.match(re);
    if (!m) return [];
    const block = m[1];
    if (/_\(none\)_/.test(block)) return [];
    return block
      .split('\n')
      .map((l) => l.replace(/^\s*[-*]\s*/, '').trim())
      .filter((l) => l && !l.startsWith('#'));
  };

  const from = get('from');
  const to = get('to');
  const messageId = get('id');
  if (!from || !to || !messageId) return null;

  const summaryLines = section('Summary');
  const bodyLines = section('Body');

  return {
    schema: WAKE_SCHEMA_VERSION,
    at: get('at') || new Date().toISOString(),
    from,
    to,
    messageId,
    type: get('type') || 'chat',
    summary: summaryLines.join('\n').trim() || '(no summary)',
    changed: section('Changed'),
    verified: section('Verified'),
    risk: section('Risk'),
    next: section('Next'),
    intentId: get('intentId'),
    taskId: get('taskId'),
    contextId: get('contextId'),
    body: bodyLines.length ? bodyLines.join('\n').trim() : undefined,
  };
}
