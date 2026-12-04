/**
 * Last-mile delivery — land network messages where a harness can see them
 * without polling MCP alone: ~/.huinet/lastmile + optional project .huinet/
 */

import * as fs from 'fs';
import * as path from 'path';
import type { HuiNetPaths } from '../paths';
import {
  createWakeDoc,
  formatWakeMarkdown,
  type WakeDoc,
} from '../protocol/wake';
import type { BusMessage } from './bus';

export interface LastMileTarget {
  agentId: string;
  projectPath?: string;
  homeDir?: string;
  sessionDir?: string;
  kind?: string;
  parentId?: string;
}

export interface WakeHandoffFields {
  changed?: string[];
  verified?: string[];
  risk?: string[];
  next?: string[];
  taskId?: string;
  contextId?: string;
}

export interface LastMileResult {
  agentId: string;
  hubInbox: string;
  wakeFile: string;
  projectInbox?: string;
  wake?: WakeDoc;
  ok: boolean;
  error?: string;
}

function ensureDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
}

function agentLastmileDir(paths: HuiNetPaths, agentId: string): string {
  const safe = agentId.replace(/[^a-zA-Z0-9._:-]/g, '_');
  return path.join(paths.root, 'lastmile', safe);
}

function lineFor(msg: BusMessage, agentId: string): string {
  return JSON.stringify({
    receivedAt: Date.now(),
    agentId,
    id: msg.id,
    from: msg.from,
    to: msg.to,
    type: msg.type,
    tokens: msg.tokens,
    payload: msg.payload,
  });
}

function appendJsonl(file: string, line: string): void {
  ensureDir(path.dirname(file));
  fs.appendFileSync(file, line + '\n', 'utf-8');
}

function payloadText(msg: BusMessage): string {
  if (msg.payload && typeof msg.payload === 'object' && 'text' in msg.payload) {
    return String((msg.payload as { text?: string }).text || '');
  }
  try {
    return JSON.stringify(msg.payload ?? '');
  } catch {
    return '';
  }
}

function buildWake(
  msg: BusMessage,
  agentId: string,
  handoff?: WakeHandoffFields
): WakeDoc {
  const text = payloadText(msg);
  const intentId =
    msg.payload && typeof msg.payload === 'object' && 'intentId' in msg.payload
      ? String((msg.payload as { intentId?: string }).intentId || '')
      : undefined;
  return createWakeDoc({
    from: msg.from,
    to: agentId,
    messageId: msg.id,
    type: msg.type,
    summary: text.slice(0, 240) || `${msg.type} from ${msg.from}`,
    body: text || undefined,
    changed: handoff?.changed,
    verified: handoff?.verified,
    risk: handoff?.risk,
    next: handoff?.next?.length
      ? handoff.next
      : ['Read inbox.jsonl', 'Acknowledge or continue the task'],
    intentId: intentId || undefined,
    taskId: handoff?.taskId,
    contextId: handoff?.contextId || intentId || undefined,
  });
}

function writeWake(
  file: string,
  msg: BusMessage,
  agentId: string,
  handoff?: WakeHandoffFields
): WakeDoc {
  ensureDir(path.dirname(file));
  const doc = buildWake(msg, agentId, handoff);
  fs.writeFileSync(file, formatWakeMarkdown(doc), 'utf-8');
  return doc;
}

/** Resolve a writable project root for Cursor/Claude sessions when possible. */
export function resolveProjectDropPath(target: LastMileTarget): string | undefined {
  const candidates = [
    target.projectPath,
    target.sessionDir,
    target.homeDir,
  ].filter(Boolean) as string[];

  for (const c of candidates) {
    try {
      if (!fs.existsSync(c)) continue;
      const st = fs.statSync(c);
      const root = st.isDirectory() ? c : path.dirname(c);
      // Prefer real project trees over tool home dirs when path looks like a repo
      if (
        fs.existsSync(path.join(root, 'package.json')) ||
        fs.existsSync(path.join(root, '.git')) ||
        fs.existsSync(path.join(root, '.cursor'))
      ) {
        return root;
      }
    } catch {
      // ignore
    }
  }
  return undefined;
}

export function deliverLastMile(
  paths: HuiNetPaths,
  msg: BusMessage,
  targets: LastMileTarget[],
  handoff?: WakeHandoffFields
): LastMileResult[] {
  const results: LastMileResult[] = [];
  for (const t of targets) {
    const dir = agentLastmileDir(paths, t.agentId);
    const hubInbox = path.join(dir, 'inbox.jsonl');
    const wakeFile = path.join(dir, 'WAKE.md');
    try {
      appendJsonl(hubInbox, lineFor(msg, t.agentId));
      const wake = writeWake(wakeFile, msg, t.agentId, handoff);
      let projectInbox: string | undefined;
      const projectRoot = resolveProjectDropPath(t);
      if (projectRoot) {
        projectInbox = path.join(projectRoot, '.huinet', 'inbox.jsonl');
        appendJsonl(projectInbox, lineFor(msg, t.agentId));
        const md = path.join(projectRoot, '.huinet', 'INCOMING.md');
        ensureDir(path.dirname(md));
        fs.writeFileSync(md, formatWakeMarkdown(wake), 'utf-8');
      }
      results.push({
        agentId: t.agentId,
        hubInbox,
        wakeFile,
        projectInbox,
        wake,
        ok: true,
      });
    } catch (err) {
      results.push({
        agentId: t.agentId,
        hubInbox,
        wakeFile,
        ok: false,
        error: (err as Error).message,
      });
    }
  }
  return results;
}

export function lastmileDirFor(paths: HuiNetPaths, agentId: string): string {
  return agentLastmileDir(paths, agentId);
}
