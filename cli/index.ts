#!/usr/bin/env node
/**
 * HuiNet CLI — Local Agent Fabric
 */

import { Command } from 'commander';
import * as fs from 'fs';
import * as path from 'path';
import { createConfigManager } from './config/agent-config';
import {
  httpJson,
  isHubReachable,
  ensureHubRunning,
  printHubStatus,
  runHubForeground,
  startHubDaemon,
  stopHubDaemon,
} from './hub/lifecycle';
import { createAgentScanner } from '../src/inventory';
import { loadHubConfig, getHuiNetPaths, ensureHuiNetDirs } from '../src/paths';
import {
  agentIdToMcpTarget,
  buildMcpSnippet,
  isMcpWired,
  resolveMcpServerScript,
  wireMcpTarget,
} from '../src/mcp/install';

const program = new Command();

program
  .name('huinet')
  .description(
    'HuiNet Local A2A Network — hub daemon + CLI/MCP control plane (desktop observes)'
  )
  .version('1.1.0');

// =============================================================================
// Hub lifecycle
// =============================================================================
program
  .command('start')
  .description('Start the local HuiNet hub (singleton daemon)')
  .option('-f, --foreground', 'Run in foreground')
  .action(async (options) => {
    if (options.foreground) {
      await runHubForeground();
    } else {
      await startHubDaemon();
    }
  });

program
  .command('stop')
  .description('Stop the local HuiNet hub')
  .action(async () => {
    await stopHubDaemon();
  });

program
  .command('status')
  .description('Show local hub status')
  .action(async () => {
    await printHubStatus();
  });

// =============================================================================
// Agents
// =============================================================================
const agents = program.command('agents').description('Local agent inventory');

agents
  .command('scan')
  .description('Scan this machine for installed AI agents')
  .action(async () => {
    await ensureHubRunning();
    const snap = await httpJson<{
      agents: Array<{ id: string; name: string; presence: string; binaryPath?: string }>;
    }>('/api/agents/scan', { method: 'POST', body: {} });
    printAgentTable(snap.agents);
  });

agents
  .command('list')
  .description('List discovered agents')
  .action(async () => {
    await ensureHubRunning();
    const data = await httpJson<{ agents: Array<Record<string, unknown>> }>(
      '/api/agents'
    );
    printAgentTable(data.agents as never);
  });

agents
  .command('show <id>')
  .description('Show details for one agent')
  .action(async (id: string) => {
    await ensureHubRunning();
    try {
      const agent = await httpJson<Record<string, unknown>>(
        `/api/agents/${encodeURIComponent(id)}`
      );
      const mcpTarget = agentIdToMcpTarget(id);
      console.log(
        JSON.stringify(
          {
            ...agent,
            mcpWired: mcpTarget ? isMcpWired(mcpTarget) : false,
            mcpTarget,
          },
          null,
          2
        )
      );
    } catch {
      console.error(`Agent "${id}" not found.`);
      process.exit(1);
    }
  });

agents
  .command('connect <id>')
  .description('Open agent on A2A and wire MCP when supported')
  .action(async (id: string) => {
    await ensureHubRunning();
    try {
      const result = await httpJson<{
        message: string;
        wire?: { file: string };
      }>(`/api/agents/${encodeURIComponent(id)}/a2a`, {
        method: 'POST',
        body: { open: true },
      });
      console.log(`✓ ${result.message}`);
      if (result.wire?.file) console.log(`  MCP: ${result.wire.file}`);
    } catch (err) {
      console.error(`✗ ${(err as Error).message}`);
      process.exit(1);
    }
  });

agents
  .command('disconnect <id>')
  .description('Close agent on A2A network')
  .action(async (id: string) => {
    await ensureHubRunning();
    const result = await httpJson<{ message: string }>(
      `/api/agents/${encodeURIComponent(id)}/a2a`,
      { method: 'POST', body: { open: false } }
    );
    console.log(`✓ ${result.message}`);
  });

agents
  .command('connect-all')
  .description('Open all discovered agents on A2A and wire MCP where possible')
  .action(async () => {
    await ensureHubRunning();
    const result = await httpJson<{
      opened: string[];
      wired: Array<{ target: string }>;
    }>('/api/agents/connect-all', { method: 'POST', body: {} });
    console.log(
      `✓ Opened ${result.opened.length} on A2A, wired MCP for ${result.wired.length}`
    );
  });

agents
  .command('disconnect-all')
  .description('Close all agents on A2A network')
  .action(async () => {
    await ensureHubRunning();
    const result = await httpJson<{ closed: string[] }>(
      '/api/agents/disconnect-all',
      { method: 'POST', body: {} }
    );
    console.log(`✓ Closed ${result.closed.length} agents on A2A`);
  });

agents
  .command('add <id>')
  .description('Manually register an agent binary')
  .requiredOption('--command <path>', 'Command / binary path')
  .option('--name <name>', 'Display name')
  .action(async (id: string, options: { command: string; name?: string }) => {
    const configManager = createConfigManager();
    await configManager.load();
    await configManager.setAgent({
      id,
      name: options.name || id,
      command: options.command,
    });
    console.log(`✓ Agent "${id}" added.`);
    if (await isHubReachable()) {
      await httpJson('/api/agents/scan', { method: 'POST', body: {} });
    }
  });

agents
  .command('remove <id>')
  .description('Remove a manually configured agent')
  .action(async (id: string) => {
    const configManager = createConfigManager();
    await configManager.load();
    const removed = await configManager.removeAgent(id);
    console.log(removed ? `✓ Removed "${id}"` : `✗ "${id}" not found`);
  });

function printAgentTable(
  agentsList: Array<{
    id: string;
    name: string;
    presence: string;
    binaryPath?: string;
    online?: boolean;
    a2aOpen?: boolean;
    mcpWired?: boolean;
  }>
): void {
  if (!agentsList.length) {
    console.log('No agents discovered. Install Claude Code, Codex, Cursor, etc.');
    return;
  }
  console.log('\nLocal Agents\n');
  for (const a of agentsList) {
    const mark = a.a2aOpen
      ? '\x1b[32m●\x1b[0m'
      : a.presence === 'connected' || a.online
        ? '\x1b[32m●\x1b[0m'
        : a.presence === 'running'
          ? '\x1b[33m●\x1b[0m'
          : a.presence === 'installed'
            ? '\x1b[36m●\x1b[0m'
            : '○';
    const flags = [
      a.presence,
      a.a2aOpen ? 'a2a:open' : 'a2a:closed',
      a.mcpWired ? 'mcp' : null,
    ]
      .filter(Boolean)
      .join(', ');
    console.log(`  ${mark} ${a.name} (${a.id})  [${flags}]`);
    if (a.binaryPath) console.log(`      ${a.binaryPath}`);
  }
  console.log('');
}

// =============================================================================
// Context
// =============================================================================
const context = program.command('context').description('Shared context hub');

context
  .command('list')
  .description('List memory entries')
  .option('--project <slug>', 'Filter by project')
  .action(async (options) => {
    await ensureHubRunning();
    const q = options.project
      ? `/api/context?project=${encodeURIComponent(options.project)}`
      : '/api/context';
    const data = await httpJson<{ memories: Array<Record<string, unknown>> }>(
      q
    );
    for (const m of data.memories) {
      console.log(`- [${m.kind}] ${m.title} (${m.id})`);
    }
  });

context
  .command('search <query>')
  .description('Search shared memories')
  .action(async (query: string) => {
    await ensureHubRunning();
    const data = await httpJson<{ memories: Array<Record<string, unknown>> }>(
      `/api/context?q=${encodeURIComponent(query)}`
    );
    console.log(JSON.stringify(data.memories, null, 2));
  });

context
  .command('upsert')
  .description('Create or update a memory')
  .requiredOption('--title <title>', 'Title')
  .requiredOption('--body <body>', 'Body')
  .option('--kind <kind>', 'fact|decision|preference|artifact|thread_summary', 'fact')
  .option('--scope <scope>', 'global|project|agent-private', 'global')
  .option('--project <slug>', 'Project slug')
  .action(async (options) => {
    await ensureHubRunning();
    const entry = await httpJson('/api/context', {
      method: 'POST',
      body: {
        kind: options.kind,
        title: options.title,
        body: options.body,
        scope: options.scope,
        project: options.project,
        tags: [],
      },
    });
    console.log('✓ Saved', (entry as { id: string }).id);
  });

context
  .command('import')
  .description('Import sessions from a local agent into the context hub')
  .requiredOption('--from <source>', 'claude|codex|cursor')
  .option('--project <slug>', 'Project scope')
  .option('--limit <n>', 'Max sessions', '20')
  .action(async (options) => {
    await ensureHubRunning();
    const result = await httpJson<{ imported: number; skipped: number }>(
      '/api/context/import',
      {
        method: 'POST',
        body: {
          from: options.from,
          project: options.project,
          limit: parseInt(options.limit, 10),
        },
      }
    );
    console.log(`✓ Imported ${result.imported} (skipped ${result.skipped})`);
  });

context
  .command('migrate')
  .description('Export a context package for another agent')
  .option('--to <agentId>', 'Target agent id')
  .option('--project <slug>', 'Project scope')
  .option('--out <file>', 'Write markdown to file')
  .action(async (options) => {
    await ensureHubRunning();
    const pkg = await httpJson<{ markdown: string; memories: unknown[] }>(
      '/api/context/migrate',
      {
        method: 'POST',
        body: { targetAgent: options.to, project: options.project },
      }
    );
    if (options.out) {
      fs.writeFileSync(options.out, pkg.markdown, 'utf-8');
      console.log(`✓ Wrote ${options.out} (${pkg.memories.length} memories)`);
    } else {
      console.log(pkg.markdown);
    }
  });

// =============================================================================
// Bus
// =============================================================================
const bus = program.command('bus').description('Local A2A message bus');

bus
  .command('peers')
  .description('List connected agents on the bus')
  .action(async () => {
    await ensureHub();
    const data = await httpJson<{ agents: Array<{ id: string; name: string }> }>(
      '/api/agents/connected'
    );
    if (!data.agents.length) {
      console.log('No agents connected. Register via WS or MCP.');
      return;
    }
    for (const a of data.agents) {
      console.log(`  ● ${a.name} (${a.id})`);
    }
  });

bus
  .command('send <to>')
  .description(
    'Send via network deliver (last-mile + traffic); comma-separated for fanout'
  )
  .requiredOption('--message <text>', 'Message text')
  .option('--from <id>', 'Sender id', 'cli')
  .action(async (to: string, options) => {
    await ensureHub();
    const targets = to.includes(',')
      ? to
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : to;
    const result = await httpJson<{
      ok: boolean;
      delivered: number;
      peers: string[];
      topology?: string;
    }>('/api/deliver', {
      method: 'POST',
      body: {
        to: targets,
        from: options.from,
        text: options.message,
        type: 'chat',
      },
    });
    console.log(
      `✓ Delivered ${result.delivered} · ${result.topology || 'unicast'} → ${(result.peers || []).join(', ')}`
    );
  });

bus
  .command('listen')
  .description('Print recent bus messages')
  .action(async () => {
    await ensureHub();
    const data = await httpJson<{ messages: unknown[] }>('/api/bus/messages');
    console.log(JSON.stringify(data.messages, null, 2));
  });

bus
  .command('inbox <agentId>')
  .description('Poll an agent mailbox (for MCP peers without WS push)')
  .option('--all', 'Include read messages')
  .action(async (agentId: string, options) => {
    await ensureHub();
    const qs = options.all ? '' : '&unread=1';
    const data = await httpJson(
      `/api/mailbox?agentId=${encodeURIComponent(agentId)}${qs}`
    );
    console.log(JSON.stringify(data, null, 2));
  });

// =============================================================================
// Tasks
// =============================================================================
const tasksCmd = program.command('tasks').description('Fabric A2A tasks');

tasksCmd
  .command('list')
  .option('--to <id>', 'Filter by assignee')
  .option('--status <status>', 'pending|running|completed|failed')
  .action(async (options) => {
    await ensureHub();
    const q = new URLSearchParams();
    if (options.to) q.set('to', options.to);
    if (options.status) q.set('status', options.status);
    const qs = q.toString();
    const data = await httpJson(`/api/tasks${qs ? `?${qs}` : ''}`);
    console.log(JSON.stringify(data, null, 2));
  });

tasksCmd
  .command('create <to>')
  .requiredOption('--title <text>', 'Task title')
  .option('--description <text>', 'Details')
  .option('--from <id>', 'Requester id', 'cli')
  .action(async (to: string, options) => {
    await ensureHub();
    const task = await httpJson('/api/tasks', {
      method: 'POST',
      body: {
        to,
        title: options.title,
        description: options.description,
        from: options.from,
      },
    });
    console.log('✓ Task', (task as { id: string }).id);
  });

tasksCmd
  .command('complete <taskId>')
  .option('--result <text>', 'Result text')
  .option('--fail <reason>', 'Mark failed with reason')
  .action(async (taskId: string, options) => {
    await ensureHub();
    const task = await httpJson(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: 'POST',
      body: options.fail
        ? { status: 'failed', error: options.fail }
        : {
            status: 'completed',
            result: options.result ? { text: options.result } : { ok: true },
          },
    });
    console.log('✓', (task as { status: string }).status, taskId);
  });

const netCmd = program.command('net').description('Outbound internet via local hub');
netCmd
  .command('fetch <url>')
  .description('GET/POST a public URL through the hub bridge')
  .option('--method <m>', 'HTTP method', 'GET')
  .option('--body <text>', 'Request body')
  .action(async (url: string, options) => {
    await ensureHub();
    const data = await httpJson('/api/net/fetch', {
      method: 'POST',
      body: { url, method: options.method, body: options.body },
    });
    console.log(JSON.stringify(data, null, 2));
  });

// =============================================================================
// Network waist — Intent / Resolve / Deliver / Plane (CLI = control plane)
// =============================================================================
const intentCmd = program
  .command('intent')
  .description('IntentDocs on the local network (publish / list / import)');

intentCmd
  .command('list')
  .description('List circulating IntentDocs')
  .option('--status <status>', 'Filter by status')
  .option('--json', 'Raw JSON')
  .action(async (options) => {
    await ensureHub();
    const qs = options.status
      ? `?status=${encodeURIComponent(options.status)}`
      : '';
    const data = await httpJson<{
      intents: Array<{
        id: string;
        goal: string;
        capabilities: string[];
        status: string;
        project?: string;
      }>;
    }>(`/api/intent${qs}`);
    if (options.json) {
      console.log(JSON.stringify(data, null, 2));
      return;
    }
    if (!data.intents.length) {
      console.log('No IntentDocs.');
      return;
    }
    for (const doc of data.intents) {
      const caps = doc.capabilities.length
        ? ` [${doc.capabilities.join(', ')}]`
        : '';
      console.log(`  ${doc.status.padEnd(10)} ${doc.id}  ${doc.goal}${caps}`);
    }
  });

intentCmd
  .command('publish')
  .description('Publish an IntentDoc')
  .requiredOption('--goal <text>', 'Goal text')
  .option('--capabilities <list>', 'Comma-separated capability tags')
  .option('--caps <list>', 'Alias of --capabilities')
  .option('--project <name>', 'Project scope')
  .option('--from <id>', 'Publisher id', 'cli')
  .action(async (options) => {
    await ensureHub();
    const capRaw = options.capabilities || options.caps;
    const capabilities = capRaw
      ? String(capRaw)
          .split(',')
          .map((s: string) => s.trim())
          .filter(Boolean)
      : [];
    const doc = await httpJson<{ id: string; status: string }>('/api/intent', {
      method: 'POST',
      body: {
        goal: options.goal,
        capabilities,
        project: options.project,
        from: options.from,
      },
    });
    console.log('✓ Intent', doc.id, doc.status);
  });

intentCmd
  .command('import')
  .description('Import IntentDocs from a JSONL file')
  .requiredOption('--file <path>', 'Path to JSONL (one IntentDoc JSON per line)')
  .action(async (options) => {
    await ensureHub();
    const jsonl = fs.readFileSync(path.resolve(options.file), 'utf-8');
    const res = await httpJson<{ imported: number; skipped: number }>(
      '/api/intent/import',
      { method: 'POST', body: { jsonl } }
    );
    console.log(`✓ Imported ${res.imported} (skipped ${res.skipped})`);
  });

program
  .command('resolve')
  .description('Resolve capability tags → candidate local agents')
  .option('--capability <tag>', 'Single capability')
  .option('--capabilities <list>', 'Comma-separated capabilities')
  .option('--caps <list>', 'Alias of --capabilities')
  .option('--project <name>', 'Project scope')
  .option('--all', 'Include peers not yet a2a-open')
  .option('--sessions', 'Include chat session nodes')
  .option('--json', 'Raw JSON')
  .action(async (options) => {
    await ensureHub();
    const q = new URLSearchParams();
    if (options.capability) q.set('capability', options.capability);
    const capsList = options.capabilities || options.caps;
    if (capsList) q.set('capabilities', capsList);
    if (options.project) q.set('project', options.project);
    if (options.all) q.set('open', '0');
    if (options.sessions) q.set('sessions', '1');
    const qs = q.toString();
    const data = await httpJson<{
      hits: Array<{
        agentId: string;
        name: string;
        score: number;
        reasons: string[];
      }>;
    }>(`/api/resolve${qs ? `?${qs}` : ''}`);
    if (options.json) {
      console.log(JSON.stringify(data, null, 2));
      return;
    }
    if (!data.hits.length) {
      console.log('No candidates.');
      return;
    }
    for (const h of data.hits) {
      console.log(
        `  ${String(h.score).padStart(3)}  ${h.name} (${h.agentId})  ${h.reasons.join(', ')}`
      );
    }
  });

program
  .command('deliver')
  .description('Deliver a message (optionally bound to an IntentDoc)')
  .requiredOption('--to <ids>', 'Comma-separated agent ids (or *)')
  .requiredOption('--text <message>', 'Delivery text')
  .option('--intent <id>', 'IntentDoc id')
  .option('--from <id>', 'Sender id', 'cli')
  .action(async (options) => {
    await ensureHub();
    const to =
      options.to === '*'
        ? '*'
        : String(options.to)
            .split(',')
            .map((s: string) => s.trim())
            .filter(Boolean);
    const res = await httpJson<{ delivered: number; peers: string[] }>(
      '/api/deliver',
      {
        method: 'POST',
        body: {
          to,
          text: options.text,
          intentId: options.intent,
          from: options.from,
        },
      }
    );
    console.log(`✓ Delivered to ${res.delivered} peer(s)`, res.peers.join(', '));
  });

const planeCmd = program
  .command('plane')
  .description('Shared Plane — claims / evidence / decisions / critiques');

planeCmd
  .command('list')
  .description('List Shared Plane entries')
  .option('--kind <kind>', 'claim|evidence|decision|critique')
  .option('--intent <id>', 'Filter by intent id')
  .option('--project <name>', 'Project scope')
  .option('--json', 'Raw JSON')
  .action(async (options) => {
    await ensureHub();
    const q = new URLSearchParams();
    if (options.kind) q.set('kind', options.kind);
    if (options.intent) q.set('intentId', options.intent);
    if (options.project) q.set('project', options.project);
    const qs = q.toString();
    const data = await httpJson<{
      entries: Array<{
        id: string;
        kind: string;
        text: string;
        agentId?: string;
        intentId?: string;
      }>;
    }>(`/api/plane${qs ? `?${qs}` : ''}`);
    if (options.json) {
      console.log(JSON.stringify(data, null, 2));
      return;
    }
    if (!data.entries.length) {
      console.log('Plane empty.');
      return;
    }
    for (const e of data.entries) {
      const who = e.agentId ? ` @${e.agentId}` : '';
      console.log(`  [${e.kind}]${who}  ${e.text}`);
    }
  });

planeCmd
  .command('post')
  .description('Post to the Shared Plane')
  .requiredOption('--kind <kind>', 'claim|evidence|decision|critique')
  .requiredOption('--text <text>', 'Entry text')
  .option('--intent <id>', 'Related IntentDoc id')
  .option('--agent <id>', 'Author agent id', 'cli')
  .option('--project <name>', 'Project scope')
  .action(async (options) => {
    await ensureHub();
    const entry = await httpJson<{ id: string; kind: string }>('/api/plane', {
      method: 'POST',
      body: {
        kind: options.kind,
        text: options.text,
        intentId: options.intent,
        agentId: options.agent,
        project: options.project,
      },
    });
    console.log('✓ Plane', entry.kind, entry.id);
  });

const trafficCmd = program
  .command('traffic')
  .description('Network traffic ledger — topology hops ↔ induced tokens');

trafficCmd
  .command('report')
  .description('Show traffic by topology (unicast / fanout / broadcast)')
  .option('--limit <n>', 'Recent events', '20')
  .option('--json', 'Raw JSON')
  .action(async (options) => {
    await ensureHub();
    const limit = Number(options.limit || 20) || 20;
    const data = await httpJson<{
      totals: { events: number; hops: number; bytes: number; tokens: number };
      byTopology: Array<{
        topology: string;
        events: number;
        hops: number;
        tokens: number;
        bytes: number;
        tokensPerEvent: number;
      }>;
      relativeToUnicast: Record<string, number | null>;
      recent: Array<{
        topology: string;
        from: string;
        to: string | string[];
        tokens: number;
        hops: number;
      }>;
    }>(`/api/traffic?limit=${limit}`);
    if (options.json) {
      console.log(JSON.stringify(data, null, 2));
      return;
    }
    console.log('\nHuiNet traffic report\n');
    console.log(
      `  Totals  ${data.totals.events} hops · ${data.totals.tokens} tok · ${data.totals.bytes} B`
    );
    console.log('  By topology');
    for (const b of data.byTopology) {
      const rel = data.relativeToUnicast[b.topology];
      const relTxt =
        rel == null ? '' : ` · ×${rel.toFixed(2)} vs unicast tok/event`;
      console.log(
        `    ${b.topology.padEnd(10)} events=${b.events} hops=${b.hops} tokens=${b.tokens}${relTxt}`
      );
    }
    if (data.recent.length) {
      console.log('\n  Recent');
      for (const e of data.recent.slice(0, 8)) {
        const to = Array.isArray(e.to) ? e.to.join(',') : e.to;
        console.log(
          `    [${e.topology}] ${e.from} → ${to}  ${e.tokens}t  hops=${e.hops}`
        );
      }
    }
    console.log('');
  });

program
  .command('ps')
  .description('Network snapshot: hub + peers + waist counters')
  .option('--json', 'Raw JSON')
  .action(async (options) => {
    await ensureHub();
    const [status, agents, intents, plane] = await Promise.all([
      httpJson<Record<string, unknown>>('/api/status'),
      httpJson<{ agents: Array<{ id: string; name: string; a2aOpen?: boolean; presence?: string }> }>(
        '/api/agents'
      ),
      httpJson<{ intents: unknown[] }>('/api/intent'),
      httpJson<{ entries: unknown[] }>('/api/plane'),
    ]);
    if (options.json) {
      console.log(
        JSON.stringify(
          {
            status,
            peers: agents.agents.filter((a) => a.a2aOpen),
            intentCount: intents.intents.length,
            planeCount: plane.entries.length,
          },
          null,
          2
        )
      );
      return;
    }
    console.log('\nHuiNet dashboard\n');
    console.log(
      `  Hub     running  pid ${status.pid}  ${status.httpUrl}`
    );
    console.log(
      `  Peers   ${status.openPeers ?? agents.agents.filter((a) => a.a2aOpen).length} open / ${status.inventoryCount} inventory`
    );
    console.log(
      `  Waist   ${intents.intents.length} intents · ${plane.entries.length} plane · ${status.unreadMail ?? 0} mail · ${status.openTasks ?? 0} tasks`
    );
    const open = agents.agents.filter((a) => a.a2aOpen);
    if (open.length) {
      console.log('\n  Open peers');
      for (const a of open.slice(0, 24)) {
        console.log(`    ● ${a.name} (${a.id})`);
      }
      if (open.length > 24) console.log(`    … +${open.length - 24} more`);
    }
    console.log('');
  });

// =============================================================================
// Brief
// =============================================================================
// =============================================================================
// Lease / presence / ledger (embeddable fabric controls)
// =============================================================================
const leaseCmd = program
  .command('lease')
  .description('Worktree single-writer lease (presence gate)');

leaseCmd
  .command('acquire')
  .requiredOption('--agent <id>', 'Agent id holding the lease')
  .requiredOption('--project <path>', 'Project / worktree path')
  .option('--ttl <ms>', 'TTL milliseconds', '900000')
  .option('--force', 'Steal lease')
  .action(async (options) => {
    await ensureHub();
    const result = await httpJson('/api/v1/lease', {
      method: 'POST',
      body: {
        agentId: options.agent,
        projectPath: options.project,
        ttlMs: Number(options.ttl) || 900000,
        force: Boolean(options.force),
      },
    });
    console.log(JSON.stringify(result, null, 2));
  });

leaseCmd
  .command('release')
  .requiredOption('--agent <id>', 'Agent id')
  .option('--project <path>', 'Project path')
  .option('--lease <id>', 'Lease id')
  .action(async (options) => {
    await ensureHub();
    const result = await httpJson('/api/v1/lease/release', {
      method: 'POST',
      body: {
        agentId: options.agent,
        projectPath: options.project,
        leaseId: options.lease,
      },
    });
    console.log(JSON.stringify(result, null, 2));
  });

leaseCmd
  .command('list')
  .description('List presence + leases')
  .action(async () => {
    await ensureHub();
    const data = await httpJson('/api/v1/presence');
    console.log(JSON.stringify(data, null, 2));
  });

program
  .command('egress')
  .description('Forward a deliver to a remote A2A/HuiNet HTTP endpoint (optional P5)')
  .requiredOption('--url <baseUrl>', 'Remote hub/agent base URL')
  .requiredOption('--to <ids>', 'Remote agent id(s), comma-separated')
  .requiredOption('--text <message>', 'Message text')
  .option('--from <id>', 'Sender id', 'cli')
  .option('--path <deliverPath>', 'Remote deliver path', '/api/deliver')
  .option('--token <bearer>', 'Optional Bearer token')
  .action(async (options) => {
    await ensureHub();
    const to = String(options.to)
      .split(',')
      .map((s: string) => s.trim())
      .filter(Boolean);
    const result = await httpJson('/api/v1/egress', {
      method: 'POST',
      body: {
        baseUrl: options.url,
        deliverPath: options.path,
        token: options.token,
        to: to.length === 1 ? to[0] : to,
        from: options.from,
        text: options.text,
      },
    });
    console.log(JSON.stringify(result, null, 2));
  });

program
  .command('ledger')
  .description('Append-only activity ledger (deliver / lease / wake / failure)')
  .option('--limit <n>', 'Max events', '40')
  .option('--kind <kind>', 'Filter kind')
  .option('--agent <id>', 'Filter agent id')
  .option('--json', 'Raw JSON')
  .action(async (options) => {
    await ensureHub();
    const q = new URLSearchParams();
    q.set('limit', String(options.limit || 40));
    if (options.kind) q.set('kind', options.kind);
    if (options.agent) q.set('agentId', options.agent);
    const data = await httpJson<{ events: Array<Record<string, unknown>> }>(
      `/api/v1/ledger?${q.toString()}`
    );
    if (options.json) {
      console.log(JSON.stringify(data, null, 2));
      return;
    }
    for (const e of data.events || []) {
      const when = new Date(Number(e.at) || 0).toISOString();
      console.log(
        `${when}  ${String(e.kind).padEnd(14)}  ${e.from || e.agentId || '-'} → ${
          Array.isArray(e.to) ? e.to.join(',') : e.to || '-'
        }  ${e.summary || ''}`
      );
    }
  });

const briefCmd = program
  .command('brief')
  .description('Pinned fabric working-set for local agents');

briefCmd
  .command('show')
  .description('Print the fabric brief markdown')
  .action(async () => {
    await ensureHub();
    const data = await httpJson<{ markdown: string }>('/api/brief');
    console.log(data.markdown);
  });

briefCmd
  .command('pin <memoryId>')
  .option('--note <text>', 'Why this is pinned')
  .action(async (memoryId: string, options) => {
    await ensureHub();
    await httpJson('/api/brief/pin', {
      method: 'POST',
      body: { memoryId, pinnedBy: 'cli', note: options.note },
    });
    console.log('✓ Pinned', memoryId);
  });

briefCmd
  .command('unpin <memoryId>')
  .action(async (memoryId: string) => {
    await ensureHub();
    await httpJson('/api/brief/unpin', {
      method: 'POST',
      body: { memoryId },
    });
    console.log('✓ Unpinned', memoryId);
  });

// =============================================================================
// MCP
// =============================================================================
const mcpCmd = program.command('mcp').description('MCP helpers');
mcpCmd
  .command('serve')
  .description('Run the MCP stdio server (agents join the network via tools)')
  .action(async () => {
    await ensureHubRunning({ quiet: true });
    // Attach this process to MCP stdio (same entry agents already wire)
    require(resolveMcpServerScript());
  });
mcpCmd
  .command('install-config')
  .description('Print / write MCP config snippets for local agents')
  .option('--target <agent>', 'claude|cursor|codex|all', 'all')
  .option('--write', 'Write into agent config files when possible')
  .action(async (options) => {
    await ensureHubRunning();
    const snippet = await httpJson('/api/mcp/config').catch(() =>
      buildMcpSnippet()
    );
    console.log('\nMCP config snippet:\n');
    console.log(JSON.stringify(snippet, null, 2));
    console.log('');

    if (!options.write) {
      console.log('Pass --write to merge into Claude/Cursor config files.');
      console.log('Or: huinet agents connect claude-code');
      return;
    }

    const targets =
      options.target === 'all'
        ? ['claude', 'cursor', 'codex']
        : [options.target as string];

    for (const t of targets) {
      try {
        const result = await httpJson<{ message: string; file: string }>(
          '/api/mcp/wire',
          { method: 'POST', body: { target: t } }
        ).catch(() => wireMcpTarget(t));
        console.log(`✓ ${result.message} → ${result.file}`);
      } catch (err) {
        console.warn(`⚠ ${t}: ${(err as Error).message}`);
      }
    }
  });

mcpCmd
  .command('status')
  .description('Show which agents have HuiNet MCP wired')
  .action(async () => {
    const status = {
      claude: isMcpWired('claude'),
      cursor: isMcpWired('cursor'),
      codex: isMcpWired('codex'),
    };
    console.log('\nMCP wiring\n');
    for (const [k, v] of Object.entries(status)) {
      console.log(`  ${v ? '\x1b[32m●\x1b[0m' : '○'} ${k}`);
    }
    console.log('');
  });

// =============================================================================
// App
// =============================================================================
program
  .command('app')
  .description('Launch HuiNet as a desktop window (Electron)')
  .option('--browser', 'Open in system browser instead (debug)')
  .option('--quit', 'Quit the HuiNet desktop app (and optionally stop hub with --stop-hub)')
  .option('--stop-hub', 'Also stop the local hub when used with --quit')
  .action(async (options) => {
    const { spawn, execSync } = await import('child_process');
    const config = loadHubConfig();
    const url = `http://${config.host}:${config.httpPort}/`;

    if (options.quit) {
      const desktopDir = path.resolve(__dirname, '../../apps/desktop');
      const pidFile = path.join(
        process.env.HOME || process.env.USERPROFILE || '',
        '.huinet',
        'desktop.pid'
      );
      try {
        if (fs.existsSync(pidFile)) {
          const pid = parseInt(fs.readFileSync(pidFile, 'utf-8').trim(), 10);
          if (pid) {
            try {
              process.kill(pid, 'SIGTERM');
            } catch {
              // already gone
            }
          }
          fs.unlinkSync(pidFile);
        }
      } catch {
        // ignore
      }
      try {
        execSync(`pkill -f "${desktopDir}/node_modules/electron" || true`, {
          stdio: 'ignore',
        });
      } catch {
        // ignore
      }
      console.log('✓ HuiNet desktop quit signal sent');
      if (options.stopHub) {
        await stopHubDaemon();
      } else {
        console.log('  Hub still running. Stop with: huinet stop');
      }
      return;
    }

    if (options.browser) {
      await ensureHub();
      const open =
        process.platform === 'darwin'
          ? 'open'
          : process.platform === 'win32'
            ? 'start'
            : 'xdg-open';
      spawn(open, [url], { detached: true, stdio: 'ignore' }).unref();
      console.log(`✓ Opened browser ${url}`);
      return;
    }

    const desktopDir = path.resolve(__dirname, '../../apps/desktop');
    const electronBin = path.join(
      desktopDir,
      'node_modules/.bin/electron' + (process.platform === 'win32' ? '.cmd' : '')
    );
    const mainJs = path.join(desktopDir, 'electron/main.cjs');

    if (!fs.existsSync(mainJs)) {
      console.error('Desktop shell missing. Expected apps/desktop/electron/main.cjs');
      process.exit(1);
    }
    if (!fs.existsSync(electronBin)) {
      console.error('Electron not installed. Run: npm install --prefix apps/desktop');
      process.exit(1);
    }

    // Ensure UI build exists
    const uiIndex = path.join(desktopDir, 'dist/index.html');
    if (!fs.existsSync(uiIndex)) {
      console.log('Building UI…');
      const build = spawn(
        process.platform === 'win32' ? 'npm.cmd' : 'npm',
        ['run', 'build'],
        { cwd: desktopDir, stdio: 'inherit' }
      );
      await new Promise<void>((resolve, reject) => {
        build.on('exit', (code) =>
          code === 0 ? resolve() : reject(new Error('UI build failed'))
        );
      });
    }

    spawn(electronBin, ['.'], {
      cwd: desktopDir,
      detached: true,
      stdio: 'ignore',
      env: { ...process.env },
    }).unref();
    console.log('✓ Launched HuiNet desktop app');
  });

// =============================================================================
// Doctor
// =============================================================================
program
  .command('demo')
  .description(
    'Cold-start Show HN walk: seed demo peers → intent → resolve → deliver → plane'
  )
  .option('--no-seed', 'Skip seeding synthetic demo peers')
  .option('--json', 'Print final status as JSON')
  .action(async (options) => {
    await ensureHub();
    if (options.seed !== false) {
      const seeded = await httpJson<{ seeded: number }>('/api/demo/seed', {
        method: 'POST',
        body: { open: true },
      });
      console.log(`✓ Seeded ${seeded.seeded} demo peers`);
    }

    const intent = await httpJson<{ id: string }>('/api/intent', {
      method: 'POST',
      body: {
        goal: 'Show HN: confirm local Agent Network waist',
        capabilities: ['mcp', 'code'],
        successCriteria: ['resolve hits demo peers', 'plane decision posted'],
        from: 'show-hn-demo',
      },
    });
    console.log(`✓ Intent ${intent.id}`);

    const hits = await httpJson<{
      hits: Array<{ agentId: string; name: string; score: number }>;
    }>('/api/resolve?capabilities=mcp,code');
    if (!hits.hits.length) {
      console.error('✗ No resolve hits — try: huinet demo (with seed)');
      process.exit(2);
    }
    console.log(
      `✓ Resolve ${hits.hits.length} → ${hits.hits
        .slice(0, 3)
        .map((h) => h.name)
        .join(' | ')}`
    );

    const to = hits.hits.slice(0, 3).map((h) => h.agentId);
    const delivered = await httpJson<{ delivered: number }>('/api/deliver', {
      method: 'POST',
      body: {
        to,
        text: 'Show HN demo deliver',
        intentId: intent.id,
        from: 'show-hn-demo',
      },
    });
    console.log(`✓ Delivered to ${delivered.delivered} peer(s)`);

    const plane = await httpJson<{ id: string; kind: string }>('/api/plane', {
      method: 'POST',
      body: {
        kind: 'decision',
        text: 'Show HN demo: network waist OK',
        intentId: intent.id,
        agentId: 'show-hn-demo',
      },
    });
    console.log(`✓ Plane ${plane.kind} ${plane.id}`);

    const status = await httpJson<Record<string, unknown>>('/api/status');
    if (options.json) {
      console.log(JSON.stringify({ intent, hits: hits.hits, delivered, plane, status }, null, 2));
    } else {
      console.log('\nNext:');
      console.log('  huinet ps');
      console.log('  open http://127.0.0.1:19527   # Dashboard (read-only monitor)');
      console.log('');
    }
  });

program
  .command('doctor')
  .description('Check HuiNet local hub health')
  .action(async () => {
    console.log('\nHuiNet System Check\n');
    const checks: { name: string; pass: boolean }[] = [];
    const nodeOk = parseInt(process.version.slice(1).split('.')[0], 10) >= 18;
    checks.push({ name: `Node.js ${process.version}`, pass: nodeOk });

    ensureHuiNetDirs();
    checks.push({
      name: 'Config directory ~/.huinet',
      pass: fs.existsSync(getHuiNetPaths().root),
    });

    let reachable = await isHubReachable();
    if (!reachable) {
      console.log('  Hub offline — attempting auto-start…');
      await ensureHubRunning({ quiet: true });
      reachable = await isHubReachable();
    }
    checks.push({ name: 'Hub HTTP reachable', pass: reachable });

    const scanner = createAgentScanner();
    const snap = await scanner.scan();
    checks.push({
      name: `Agents discovered: ${snap.agents.length}`,
      pass: snap.agents.length > 0,
    });
    checks.push({ name: 'MCP wired: Claude', pass: isMcpWired('claude') });
    checks.push({ name: 'MCP wired: Cursor', pass: isMcpWired('cursor') });
    checks.push({ name: 'MCP wired: Codex', pass: isMcpWired('codex') });

    for (const check of checks) {
      const icon = check.pass ? '✓' : '✗';
      const color = check.pass ? '\x1b[32m' : '\x1b[31m';
      console.log(`  ${color}${icon}\x1b[0m ${check.name}`);
    }
    console.log('');
  });

async function ensureHub(): Promise<void> {
  const ok = await ensureHubRunning();
  if (!ok) {
    console.error('Failed to start HuiNet hub.');
    process.exit(1);
  }
}

// =============================================================================
// Network waist (preferred grouping — top-level commands kept for compat)
// =============================================================================
const network = program
  .command('network')
  .description(
    'Local A2A network waist — demo · peers · traffic · deliver (aliases of top-level cmds)'
  );

network
  .command('demo')
  .description('Alias of `huinet demo` — seed → intent → resolve → deliver → plane')
  .option('--no-seed', 'Skip seeding synthetic demo peers')
  .option('--json', 'Print final status as JSON')
  .action(async (options) => {
    // Same cold-start walk as top-level `huinet demo`
    await ensureHub();
    if (options.seed !== false) {
      const seeded = await httpJson<{ seeded: number }>('/api/demo/seed', {
        method: 'POST',
        body: { open: true },
      });
      console.log(`✓ Seeded ${seeded.seeded} demo peers`);
    }
    const intent = await httpJson<{ id: string }>('/api/intent', {
      method: 'POST',
      body: {
        goal: 'Show HN: confirm local Agent Network waist',
        capabilities: ['mcp', 'code'],
        successCriteria: ['resolve hits demo peers', 'plane decision posted'],
        from: 'show-hn-demo',
      },
    });
    console.log(`✓ Intent ${intent.id}`);
    const hits = await httpJson<{
      hits: Array<{ agentId: string; name: string; score: number }>;
    }>('/api/resolve?capabilities=mcp,code');
    if (!hits.hits.length) {
      console.error('✗ No resolve hits — try: huinet network demo');
      process.exit(2);
    }
    console.log(
      `✓ Resolve ${hits.hits.length} → ${hits.hits
        .slice(0, 3)
        .map((h) => h.name)
        .join(' | ')}`
    );
    const to = hits.hits.slice(0, 3).map((h) => h.agentId);
    const delivered = await httpJson<{ delivered: number }>('/api/deliver', {
      method: 'POST',
      body: {
        to,
        text: 'Show HN demo deliver',
        intentId: intent.id,
        from: 'show-hn-demo',
      },
    });
    console.log(`✓ Delivered to ${delivered.delivered} peer(s)`);
    const plane = await httpJson<{ id: string; kind: string }>('/api/plane', {
      method: 'POST',
      body: {
        kind: 'decision',
        text: 'Show HN demo: network waist OK',
        intentId: intent.id,
        agentId: 'show-hn-demo',
      },
    });
    console.log(`✓ Plane ${plane.kind} ${plane.id}`);
    if (options.json) {
      console.log(
        JSON.stringify({ intent, hits: hits.hits, delivered, plane }, null, 2)
      );
    } else {
      console.log('\nNext: huinet network ps · huinet network traffic\n');
    }
  });

network
  .command('ps')
  .description('Alias of `huinet ps` — hub + peers + waist counters')
  .option('--json', 'Raw JSON')
  .action(async (options) => {
    await ensureHub();
    const [status, agents, intents, plane] = await Promise.all([
      httpJson<Record<string, unknown>>('/api/status'),
      httpJson<{
        agents: Array<{
          id: string;
          name: string;
          a2aOpen?: boolean;
          presence?: string;
        }>;
      }>('/api/agents'),
      httpJson<{ intents: unknown[] }>('/api/intent'),
      httpJson<{ entries: unknown[] }>('/api/plane'),
    ]);
    const open = agents.agents.filter((a) => a.a2aOpen);
    if (options.json) {
      console.log(
        JSON.stringify(
          {
            status,
            peers: open,
            intentCount: intents.intents.length,
            planeCount: plane.entries.length,
          },
          null,
          2
        )
      );
      return;
    }
    console.log('\nHuiNet network\n');
    console.log(`  Hub     running  pid ${status.pid}  ${status.httpUrl}`);
    console.log(
      `  Peers   ${status.openPeers ?? open.length} open / ${status.inventoryCount ?? agents.agents.length} inventory`
    );
    console.log(
      `  Waist   ${intents.intents.length} intents · ${plane.entries.length} plane`
    );
    if (open.length) {
      console.log('\n  Open peers');
      for (const a of open.slice(0, 24)) {
        console.log(`    ● ${a.name} (${a.id})`);
      }
    }
    console.log('');
  });

network
  .command('traffic')
  .description('Alias of `huinet traffic report`')
  .option('--limit <n>', 'Recent events', '20')
  .option('--json', 'Raw JSON')
  .action(async (options) => {
    await ensureHub();
    const limit = Number(options.limit || 20) || 20;
    const data = await httpJson<{
      totals: { events: number; hops: number; bytes: number; tokens: number };
      byTopology: Array<{
        topology: string;
        events: number;
        hops: number;
        tokens: number;
      }>;
      relativeToUnicast: Record<string, number | null>;
      recent: Array<{
        topology: string;
        from: string;
        to: string | string[];
        tokens: number;
        hops: number;
      }>;
    }>(`/api/traffic?limit=${limit}`);
    if (options.json) {
      console.log(JSON.stringify(data, null, 2));
      return;
    }
    console.log('\nHuiNet traffic report\n');
    console.log(
      `  Totals  ${data.totals.events} hops · ${data.totals.tokens} tok · ${data.totals.bytes} B`
    );
    for (const b of data.byTopology) {
      const rel = data.relativeToUnicast[b.topology];
      const relTxt =
        rel == null ? '' : ` · ×${rel.toFixed(2)} vs unicast`;
      console.log(
        `    ${b.topology.padEnd(10)} events=${b.events} hops=${b.hops} tokens=${b.tokens}${relTxt}`
      );
    }
    console.log('');
  });

network
  .command('deliver')
  .description('Deliver text to peers (last-mile + traffic)')
  .requiredOption('--to <ids>', 'Peer id(s), comma-separated')
  .requiredOption('--text <text>', 'Message text')
  .option('--from <id>', 'Sender id', 'cli')
  .option('--intent <id>', 'IntentDoc id')
  .action(async (options) => {
    await ensureHub();
    const to = String(options.to)
      .split(',')
      .map((s: string) => s.trim())
      .filter(Boolean);
    const result = await httpJson<{
      ok: boolean;
      delivered: number;
      topology?: string;
      peers: string[];
    }>('/api/deliver', {
      method: 'POST',
      body: {
        to,
        text: options.text,
        from: options.from,
        intentId: options.intent,
      },
    });
    console.log(
      `✓ Delivered ${result.delivered} · ${result.topology || 'unicast'} → ${(result.peers || []).join(', ')}`
    );
  });

network
  .command('peers')
  .description('List peers on the local network (a2a open)')
  .option('--all', 'Include discovered but not joined')
  .option('--json', 'Raw JSON')
  .action(async (options) => {
    await ensureHub();
    const data = await httpJson<{
      agents: Array<{
        id: string;
        name: string;
        a2aOpen?: boolean;
        presence?: string;
        kind?: string;
      }>;
    }>('/api/agents');
    const list = options.all
      ? data.agents
      : data.agents.filter((a) => a.a2aOpen);
    if (options.json) {
      console.log(JSON.stringify(list, null, 2));
      return;
    }
    console.log(`\nHuiNet peers (${list.length}${options.all ? '' : ' on network'})\n`);
    for (const a of list) {
      const mark = a.a2aOpen ? '●' : '○';
      console.log(`  ${mark} ${a.name}  ${a.id}  ${a.presence || ''}`);
    }
    console.log('');
  });

program.action(() => {
  program.outputHelp();
});

program.parse();
