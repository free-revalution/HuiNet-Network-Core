/**
 * Last-mile delivery — land network messages where a harness can see them
 * without polling MCP alone: ~/.huinet/lastmile + optional project .huinet/
 */

import * as fs from 'fs';
import * as path from 'path';
import type { HuiNetPaths } from '../paths';
import type { BusMessage } from './bus';

export interface LastMileTarget {
  agentId: string;
  projectPath?: string;
  homeDir?: string;
  sessionDir?: string;
  kind?: string;
  parentId?: string;
}

export interface LastMileResult {
  agentId: string;
  hubInbox: string;
  wakeFile: string;
  projectInbox?: string;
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

function writeWake(file: string, msg: BusMessage): void {
  ensureDir(path.dirname(file));
  fs.writeFileSync(
    file,
    [
      `# HuiNet last-mile wake`,
      `at: ${new Date().toISOString()}`,
      `from: ${msg.from}`,
      `type: ${msg.type}`,
      `id: ${msg.id}`,
      ``,
      `Run: huinet bus inbox <agentId>   or MCP inbox_check`,
      `Or read: inbox.jsonl beside this file`,
    ].join('\n'),
    'utf-8'
  );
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
  targets: LastMileTarget[]
): LastMileResult[] {
  const results: LastMileResult[] = [];
  for (const t of targets) {
    const dir = agentLastmileDir(paths, t.agentId);
    const hubInbox = path.join(dir, 'inbox.jsonl');
    const wakeFile = path.join(dir, 'WAKE.md');
    try {
      appendJsonl(hubInbox, lineFor(msg, t.agentId));
      writeWake(wakeFile, msg);
      let projectInbox: string | undefined;
      const projectRoot = resolveProjectDropPath(t);
      if (projectRoot) {
        projectInbox = path.join(projectRoot, '.huinet', 'inbox.jsonl');
        appendJsonl(projectInbox, lineFor(msg, t.agentId));
        // Small human/agent readable mirror
        const md = path.join(projectRoot, '.huinet', 'INCOMING.md');
        ensureDir(path.dirname(md));
        const text =
          msg.payload &&
          typeof msg.payload === 'object' &&
          'text' in (msg.payload as object)
            ? String((msg.payload as { text?: string }).text || '')
            : JSON.stringify(msg.payload);
        fs.writeFileSync(
          md,
          [
            `# Incoming HuiNet message`,
            ``,
            `- from: \`${msg.from}\``,
            `- type: \`${msg.type}\``,
            `- id: \`${msg.id}\``,
            `- at: ${new Date().toISOString()}`,
            ``,
            text,
            ``,
            `_Also appended to \`.huinet/inbox.jsonl\`_`,
          ].join('\n'),
          'utf-8'
        );
      }
      results.push({
        agentId: t.agentId,
        hubInbox,
        wakeFile,
        projectInbox,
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
