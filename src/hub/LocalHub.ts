/**
 * HuiNet Local Hub — same-machine Agent Network control plane
 */

import { EventEmitter } from 'events';
import * as http from 'http';
import * as fs from 'fs';
import * as crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import {
  ensureHuiNetDirs,
  getHuiNetPaths,
  loadHubConfig,
  saveHubConfig,
  type HubConfig,
  type HuiNetPaths,
} from '../paths';
import { createAgentScanner, type AgentScanner } from '../inventory';
import {
  createContextStore,
  importSessions,
  type ContextStore,
} from '../context';
import {
  agentIdToMcpTarget,
  buildMcpSnippet,
  isMcpWired,
  wireMcpTarget,
} from '../mcp/install';
import { AgentDirectory } from './directory';
import { MessageBus, type BusMessage } from './bus';
import {
  isA2aOpen,
  loadNetworkAccess,
  pruneA2aOpen,
  setA2aOpen,
  setManyA2aOpen,
} from './network-access';
import { HubRPC, A2AMethod, type JSONRPCRequest } from './rpc';
import { createMailbox, type Mailbox } from './mailbox';
import { createTaskBoard, type TaskBoard } from './tasks';
import { createFabricBrief, type FabricBriefStore } from './brief';
import { buildAgentCard } from './agent-card';
import { createIntentStore, type IntentStore } from './intent-store';
import { createPlaneStore, type PlaneStore } from './plane-store';
import {
  buildDemoPeers,
  isDemoPeerId,
  loadDemoPeers,
  mergeInventoryWithDemo,
  saveDemoPeers,
} from './demo-peers';
import { createTrafficLedger, type TrafficLedger } from './traffic';
import { createPresenceStore, type PresenceStore } from './presence';
import {
  createActivityLedger,
  type ActivityLedger,
} from './activity-ledger';
import { deliverLastMile } from './lastmile';
import { deliverNetwork, type DeliverInput } from './deliver';
import {
  tryAgentRoutes,
  tryBusRoutes,
  tryContextRoutes,
  tryFabricRoutes,
  tryInfraRoutes,
  tryOpsRoutes,
  tryWaistRoutes,
  type HubHttpHost,
} from './http';

export interface EnrichedAgent {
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
  /** Open to same-machine A2A fabric */
  a2aOpen: boolean;
  /** Can install HuiNet MCP */
  mcpSupported: boolean;
  /** MCP config already written */
  mcpWired: boolean;
  /** Live WebSocket registration on the hub */
  wsConnected: boolean;
  lastHeartbeat?: number;
  unreadMail?: number;
}

export interface LocalHubStatus {
  running: boolean;
  httpUrl: string;
  wsUrl: string;
  pid: number;
  connectedAgents: number;
  inventoryCount: number;
  memoryCount: number;
  openTasks?: number;
  unreadMail?: number;
  startedAt?: number;
  /** Peers with a2aOpen on the local network */
  openPeers?: number;
  intentCount?: number;
  planeCount?: number;
}

export class LocalHub extends EventEmitter {
  private paths: HuiNetPaths;
  private config: HubConfig;
  private directory = new AgentDirectory();
  private bus: MessageBus;
  private scanner: AgentScanner;
  private context: ContextStore;
  private mailbox: Mailbox;
  private tasks: TaskBoard;
  private brief: FabricBriefStore;
  private intents: IntentStore;
  private plane: PlaneStore;
  private traffic: TrafficLedger;
  private presenceStore: PresenceStore;
  private activityLedger: ActivityLedger;
  private httpServer: http.Server | null = null;
  private wss: WebSocketServer | null = null;
  private wsClients = new Map<string, WebSocket>();
  private running = false;
  private startedAt = 0;
  private token: string;

  constructor(options?: { paths?: HuiNetPaths; config?: Partial<HubConfig> }) {
    super();
    this.paths = options?.paths ?? getHuiNetPaths();
    ensureHuiNetDirs(this.paths);
    this.config = { ...loadHubConfig(this.paths), ...options?.config };
    saveHubConfig(this.config, this.paths);
    this.token = this.loadOrCreateToken();
    this.bus = new MessageBus(this.directory, this.paths);
    this.scanner = createAgentScanner({ paths: this.paths });
    this.context = createContextStore(this.paths);
    this.mailbox = createMailbox(this.paths);
    this.tasks = createTaskBoard(this.paths);
    this.brief = createFabricBrief(this.paths, this.context);
    this.intents = createIntentStore(this.paths);
    this.plane = createPlaneStore(this.paths);
    this.traffic = createTrafficLedger(this.paths);
    this.presenceStore = createPresenceStore(this.paths);
    this.activityLedger = createActivityLedger(this.paths);

    this.bus.on('message', (msg: BusMessage) => {
      this.depositMailbox(msg);
      this.fanoutBusMessage(msg);
      this.traffic.recordBusMessage(msg);
      this.runLastMile(msg);
      this.emit('busMessage', msg);
    });
  }

  private loadOrCreateToken(): string {
    try {
      if (fs.existsSync(this.paths.tokenFile)) {
        return fs.readFileSync(this.paths.tokenFile, 'utf-8').trim();
      }
    } catch {
      // ignore
    }
    const token = crypto.randomBytes(24).toString('hex');
    fs.writeFileSync(this.paths.tokenFile, token, 'utf-8');
    return token;
  }

  getToken(): string {
    return this.token;
  }

  getDirectory(): AgentDirectory {
    return this.directory;
  }

  getBus(): MessageBus {
    return this.bus;
  }

  getContext(): ContextStore {
    return this.context;
  }

  getScanner(): AgentScanner {
    return this.scanner;
  }

  getConfig(): HubConfig {
    return this.config;
  }

  getPaths(): HuiNetPaths {
    return this.paths;
  }

  async start(): Promise<void> {
    if (this.running) return;

    await this.refreshInventory();

    this.httpServer = http.createServer((req, res) => {
      void this.handleHttp(req, res);
    });

    await new Promise<void>((resolve, reject) => {
      this.httpServer!.listen(this.config.httpPort, this.config.host, () =>
        resolve()
      );
      this.httpServer!.on('error', reject);
    });

    this.wss = new WebSocketServer({
      port: this.config.wsPort,
      host: this.config.host,
    });

    this.wss.on('connection', (ws, req) => {
      this.handleWsConnection(ws, req);
    });

    this.writePid();
    this.running = true;
    this.startedAt = Date.now();
    this.emit('ready');
  }

  async stop(): Promise<void> {
    if (!this.running) return;

    for (const ws of this.wsClients.values()) {
      try {
        ws.close();
      } catch {
        // ignore
      }
    }
    this.wsClients.clear();

    await new Promise<void>((resolve) => {
      if (this.wss) {
        this.wss.close(() => resolve());
      } else resolve();
    });
    this.wss = null;

    await new Promise<void>((resolve) => {
      if (this.httpServer) {
        this.httpServer.close(() => resolve());
      } else resolve();
    });
    this.httpServer = null;

    this.clearPid();
    this.running = false;
    this.emit('stopped');
  }

  private writePid(): void {
    fs.writeFileSync(
      this.paths.daemonPid,
      String(process.pid),
      'utf-8'
    );
  }

  private clearPid(): void {
    try {
      if (fs.existsSync(this.paths.daemonPid)) {
        fs.unlinkSync(this.paths.daemonPid);
      }
    } catch {
      // ignore
    }
  }

  async refreshInventory() {
    this.scanner.setConnected(this.directory.getConnected().map((a) => a.id));
    const snap = await this.scanner.scan();
    const demos = loadDemoPeers(this.paths);
    const agents = mergeInventoryWithDemo(snap.agents, demos);
    this.directory.setInventory(agents);
    pruneA2aOpen(
      agents.map((a) => a.id),
      this.paths
    );
    return { ...snap, agents };
  }

  /** Seed synthetic peers so resolve/deliver works with zero local agents installed. */
  seedDemoPeers(options?: { open?: boolean }): {
    ok: boolean;
    agents: EnrichedAgent[];
    seeded: number;
  } {
    const demos = buildDemoPeers();
    saveDemoPeers(demos, this.paths);
    const open = options?.open !== false;
    for (const d of demos) {
      setA2aOpen(d.id, open, this.paths);
      this.directory.register({
        id: d.id,
        name: d.name,
        transport: 'api',
        connectedAt: Date.now(),
        lastHeartbeat: Date.now(),
        metadata: { demo: true },
      });
    }
    const scanned = this.directory
      .getInventory()
      .filter((a) => !isDemoPeerId(a.id));
    this.directory.setInventory(mergeInventoryWithDemo(scanned, demos));
    return {
      ok: true,
      seeded: demos.length,
      agents: this.enrichAgents().filter((a) => isDemoPeerId(a.id)),
    };
  }

  getStatus(): LocalHubStatus {
    const taskSummary = this.tasks.summary();
    const access = loadNetworkAccess(this.paths);
    const openPeers = Object.values(access.a2aOpen || {}).filter(Boolean).length;
    return {
      running: this.running,
      httpUrl: `http://${this.config.host}:${this.config.httpPort}`,
      wsUrl: `ws://${this.config.host}:${this.config.wsPort}`,
      pid: process.pid,
      connectedAgents: this.directory.getConnected().length,
      inventoryCount: this.directory.getInventory().length,
      memoryCount: this.context.list({ limit: 10000 }).length,
      openTasks: taskSummary.open,
      unreadMail: this.mailbox.unreadCount(),
      startedAt: this.startedAt || undefined,
      openPeers,
      intentCount: this.intents.list().length,
      planeCount: this.plane.list().length,
    };
  }

  enrichAgents(): EnrichedAgent[] {
    const access = loadNetworkAccess(this.paths);
    return this.directory.listAll().map((a) => {
      const mcpTarget = agentIdToMcpTarget(a.id);
      const parentId = a.parentId;
      const live =
        this.directory.get(a.id) ||
        (parentId ? this.directory.get(parentId) : undefined);
      const wsConnected =
        this.wsClients.has(a.id) ||
        (parentId ? this.wsClients.has(parentId) : false);
      const a2aOpen = Boolean(
        access.a2aOpen[a.id] ||
          (parentId ? access.a2aOpen[parentId] : false)
      );
      return {
        ...a,
        a2aOpen,
        mcpSupported: mcpTarget !== null,
        mcpWired: mcpTarget ? isMcpWired(mcpTarget) : false,
        wsConnected,
        online: wsConnected || Boolean(a.online),
        lastHeartbeat: live?.lastHeartbeat,
        unreadMail: this.mailbox.unreadCount(a.id),
      };
    });
  }

  hubUrls(): { httpUrl: string; wsUrl: string } {
    return {
      httpUrl: `http://${this.config.host}:${this.config.httpPort}`,
      wsUrl: `ws://${this.config.host}:${this.config.wsPort}`,
    };
  }

  /** Agents visible on the A2A fabric (open switch on) */
  listA2aPeers(excludeId?: string): EnrichedAgent[] {
    return this.enrichAgents().filter(
      (a) => a.a2aOpen && a.id !== excludeId
    );
  }

  private cors(res: http.ServerResponse): void {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }

  private async readBody(req: http.IncomingMessage): Promise<string> {
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
      chunks.push(chunk as Buffer);
    }
    return Buffer.concat(chunks).toString('utf-8');
  }

  private json(
    res: http.ServerResponse,
    status: number,
    body: unknown
  ): void {
    this.cors(res);
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  }

  /** Shared deliver entry used by HTTP waist router + tests. */
  deliver(body: DeliverInput) {
    return deliverNetwork(
      {
        paths: this.paths,
        bus: this.bus,
        traffic: this.traffic,
        intents: this.intents,
        presence: this.presenceStore,
        ledger: this.activityLedger,
      },
      body
    );
  }

  private httpHost(): HubHttpHost {
    return {
      paths: this.paths,
      config: this.config,
      token: this.token,
      bus: this.bus,
      mailbox: this.mailbox,
      tasks: this.tasks,
      brief: this.brief,
      intents: this.intents,
      plane: this.plane,
      traffic: this.traffic,
      presence: this.presenceStore,
      ledger: this.activityLedger,
      context: this.context,
      directory: this.directory,
      json: (res, status, body) => this.json(res, status, body),
      readBody: (req) => this.readBody(req),
      getStatus: () => this.getStatus(),
      enrichAgents: () => this.enrichAgents(),
      refreshInventory: () => this.refreshInventory(),
      seedDemoPeers: (o) => this.seedDemoPeers(o),
      connectAllSupported: () => this.connectAllSupported(),
      disconnectAll: () => this.disconnectAll(),
      hubUrls: () => this.hubUrls(),
      deliverNetwork: (body) => this.deliver(body),
      buildMcpConfigSnippet: () => this.buildMcpConfigSnippet(),
      runDoctor: () => this.runDoctor(),
      findUiRoot: () => this.findUiRoot(),
      findUiIndex: () => this.findUiIndex(),
    };
  }

  private async handleHttp(
    req: http.IncomingMessage,
    res: http.ServerResponse
  ): Promise<void> {
    this.cors(res);
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = new URL(req.url || '/', `http://${this.config.host}`);
    const p = url.pathname;

    try {
      if (p === '/api/health' && req.method === 'GET') {
        this.json(res, 200, { ok: true, ...this.getStatus() });
        return;
      }

      if (p === '/api/status' && req.method === 'GET') {
        this.json(res, 200, this.getStatus());
        return;
      }

      const host = this.httpHost();

      // Presence / lease / ledger (embeddable socket surface)
      if (await tryInfraRoutes(host, req, res, url, p)) {
        return;
      }

      // Network waist (intent / resolve / deliver / traffic / last-mile / discovery)
      if (await tryWaistRoutes(host, req, res, url, p)) {
        return;
      }

      // Agents inventory / A2A join
      if (await tryAgentRoutes(host, req, res, url, p)) {
        return;
      }

      // Bus / mailbox / fabric canvas
      if (await tryBusRoutes(host, req, res, url, p)) {
        return;
      }

      if (await tryFabricRoutes(host, req, res, url, p)) {
        return;
      }

      if (await tryContextRoutes(host, req, res, url, p)) {
        return;
      }

      if (await tryOpsRoutes(host, req, res, p)) {
        return;
      }

      this.json(res, 404, { error: 'not found' });
    } catch (err) {
      this.json(res, 500, { error: (err as Error).message });
    }
  }

  findUiRoot(): string | null {
    const path = require('path') as typeof import('path');
    const candidates = [
      path.join(__dirname, '../../apps/desktop/dist'),
      path.join(__dirname, '../../../apps/desktop/dist'),
      path.join(process.cwd(), 'apps/desktop/dist'),
    ];
    for (const c of candidates) {
      if (fs.existsSync(c)) return c;
    }
    return null;
  }

  findUiIndex(): string | null {
    const root = this.findUiRoot();
    if (!root) return null;
    const index = require('path').join(root, 'index.html');
    return fs.existsSync(index) ? index : null;
  }

  buildMcpConfigSnippet(): Record<string, unknown> {
    return buildMcpSnippet(this.token);
  }

  /**
   * Wire MCP for every supported agent and open them on A2A.
   */
  connectAllSupported(): {
    wired: ReturnType<typeof wireMcpTarget>[];
    opened: string[];
    agents: EnrichedAgent[];
  } {
    const spec = buildMcpSnippet(this.token).mcpServers.huinet;
    const wired: ReturnType<typeof wireMcpTarget>[] = [];
    const opened: string[] = [];
    const updates: Record<string, boolean> = {};

    const seenMcp = new Set<string>();
    for (const agent of this.enrichAgents()) {
      const target = agentIdToMcpTarget(agent.id);
      if (target && !seenMcp.has(target)) {
        seenMcp.add(target);
        wired.push(wireMcpTarget(target, spec));
      }
      updates[agent.id] = true;
      opened.push(agent.id);
    }
    setManyA2aOpen(updates, this.paths);

    return { wired, opened, agents: this.enrichAgents() };
  }

  disconnectAll(): { closed: string[]; agents: EnrichedAgent[] } {
    const updates: Record<string, boolean> = {};
    const closed: string[] = [];
    for (const agent of this.enrichAgents()) {
      updates[agent.id] = false;
      closed.push(agent.id);
    }
    setManyA2aOpen(updates, this.paths);
    return { closed, agents: this.enrichAgents() };
  }

  runDoctor(): {
    ok: boolean;
    checks: Array<{ name: string; pass: boolean; detail?: string }>;
  } {
    const agents = this.enrichAgents();
    const checks = [
      { name: 'Hub 运行中', pass: this.running },
      {
        name: `已发现 Agent（${agents.length}）`,
        pass: agents.length > 0,
      },
      {
        name: `A2A 开放（${agents.filter((a) => a.a2aOpen).length}）`,
        pass: agents.some((a) => a.a2aOpen),
        detail: '在「A2A 网络」页用开关开放，或点一键全连',
      },
      {
        name: 'MCP · Claude',
        pass: isMcpWired('claude'),
      },
      {
        name: 'MCP · Cursor',
        pass: isMcpWired('cursor'),
      },
      {
        name: 'MCP · Codex',
        pass: isMcpWired('codex'),
      },
      {
        name: `记忆条目（${this.context.list({ limit: 10000 }).length}）`,
        pass: true,
      },
      {
        name: `开放任务（${this.tasks.summary().open}）`,
        pass: true,
        detail: 'huinet tasks / 协作页',
      },
      {
        name: `未读邮件（${this.mailbox.unreadCount()}）`,
        pass: true,
        detail: 'MCP inbox_check',
      },
    ];
    return { ok: checks.every((c) => c.pass), checks };
  }

  private handleWsConnection(ws: WebSocket, _req: http.IncomingMessage): void {
    let agentId: string | null = null;

    ws.on('message', async (data) => {
      const text = data.toString();
      const request = HubRPC.parseRequest(text);
      if (!request) {
        HubRPC.sendResponse(
          ws,
          HubRPC.createResponse(
            null,
            undefined,
            HubRPC.createError(-32600, 'Invalid Request')
          )
        );
        return;
      }

      try {
        const result = await this.handleRpc(ws, request, () => agentId);
        if (request.method === 'a2a.register' || request.method === 'huinet.register') {
          const params = request.params as { id?: string; name?: string };
          if (params?.id) {
            agentId = params.id;
            this.wsClients.set(agentId, ws);
            this.directory.register({
              id: params.id,
              name: params.name || params.id,
              transport: 'ws',
              connectedAt: Date.now(),
              lastHeartbeat: Date.now(),
            });
            this.scanner.setConnected(
              this.directory.getConnected().map((a) => a.id)
            );
          }
        }

        if (!HubRPC.isNotification(request)) {
          HubRPC.sendResponse(
            ws,
            HubRPC.createResponse(request.id!, result)
          );
        }
      } catch (err) {
        if (!HubRPC.isNotification(request)) {
          HubRPC.sendResponse(
            ws,
            HubRPC.createResponse(
              request.id!,
              undefined,
              HubRPC.createError(-32603, (err as Error).message)
            )
          );
        }
      }
    });

    ws.on('close', () => {
      if (agentId) {
        this.wsClients.delete(agentId);
        this.directory.unregister(agentId);
      }
    });

    // Welcome
    HubRPC.sendRequest(ws, {
      jsonrpc: '2.0',
      method: 'a2a.connected',
      params: {
        wsUrl: `ws://${this.config.host}:${this.config.wsPort}`,
        httpUrl: `http://${this.config.host}:${this.config.httpPort}`,
      },
    });
  }

  private async handleRpc(
    _ws: WebSocket,
    request: JSONRPCRequest,
    getAgentId: () => string | null
  ): Promise<unknown> {
    const method = request.method;
    const params = (request.params || {}) as Record<string, unknown>;
    const from = (params.from as string) || getAgentId() || 'anonymous';

    switch (method) {
      case 'a2a.register':
      case 'huinet.register':
        return { ok: true, id: params.id };

      case A2AMethod.LIST_AGENTS:
        return { agents: this.listA2aPeers(from) };

      case A2AMethod.GET_AGENT_INFO: {
        const id = params.agentId as string;
        const agent = this.enrichAgents().find((a) => a.id === id);
        if (!agent) throw new Error(`Agent not found: ${id}`);
        if (!agent.a2aOpen && id !== from) {
          throw new Error(`Agent ${id} is not open on A2A network`);
        }
        return agent;
      }

      case A2AMethod.SEND_MESSAGE: {
        const to = params.to as string;
        if (to !== '*' && !isA2aOpen(to, this.paths) && to !== from) {
          throw new Error(`Agent ${to} is not open on A2A network`);
        }
        const msg = this.bus.publish({
          from,
          to,
          type: (params.type as string) || 'chat',
          payload: params.payload ?? params.message,
        });
        return { delivered: true, message: msg };
      }

      case A2AMethod.BROADCAST: {
        const msg = this.bus.publish({
          from,
          to: '*',
          type: (params.type as string) || 'chat',
          payload: params.payload ?? params.message,
        });
        return { delivered: true, message: msg };
      }

      case A2AMethod.HEARTBEAT:
        this.directory.heartbeat(from);
        return { ok: true, ts: Date.now() };

      case A2AMethod.TASK_EXECUTE: {
        const to = params.to as string;
        if (to !== '*' && !isA2aOpen(to, this.paths) && to !== from) {
          throw new Error(`Agent ${to} is not open on A2A network`);
        }
        const title =
          String(params.title || params.goal || params.description || 'task');
        const msg = this.bus.publish({
          from,
          to,
          type: 'task_request',
          payload: params,
        });
        const task = this.tasks.create({
          from,
          to,
          title,
          description:
            typeof params.description === 'string'
              ? params.description
              : undefined,
          messageId: msg.id,
        });
        return { accepted: true, taskId: task.id, messageId: msg.id, task };
      }

      case A2AMethod.TASK_RESULT: {
        const taskId = String(params.taskId || '');
        if (!taskId) throw new Error('taskId required');
        const status = String(params.status || 'completed');
        const task =
          status === 'failed'
            ? this.tasks.fail(taskId, String(params.error || 'failed'))
            : this.tasks.complete(taskId, params.result);
        this.bus.publish({
          from,
          to: task.from,
          type: 'task_result',
          payload: {
            taskId: task.id,
            status: task.status,
            result: task.result,
            error: task.error,
          },
        });
        return { ok: true, task };
      }

      case 'a2a.mailbox.list':
        return {
          items: this.mailbox.list(String(params.agentId || from), {
            unreadOnly: Boolean(params.unreadOnly),
          }),
        };

      case 'a2a.mailbox.read':
        return {
          marked: this.mailbox.markRead(
            (params.ids as string[]) || [],
            String(params.agentId || from)
          ),
        };

      case 'a2a.brief.get':
        return this.brief.get();

      case 'a2a.card': {
        const id = String(params.agentId || from);
        const agent = this.enrichAgents().find((a) => a.id === id);
        if (!agent) throw new Error(`Agent not found: ${id}`);
        return buildAgentCard(agent, this.hubUrls());
      }

      case 'context.search':
        return { memories: this.context.search(String(params.query || '')) };

      case 'context.upsert':
        return this.context.upsert(params as never);

      case 'context.get':
        return this.context.get(String(params.id));

      case 'context.list':
        return { memories: this.context.list(params as never) };

      case 'context.migrate':
        return this.context.migrate(params as never);

      case 'context.import':
        return importSessions({
          from: params.from as 'claude' | 'codex' | 'cursor',
          project: params.project as string | undefined,
          store: this.context,
        });

      default:
        throw Object.assign(new Error(`Method not found: ${method}`), {
          code: -32601,
        });
    }
  }

  private depositMailbox(msg: BusMessage): void {
    const recipients = this.recipientIds(msg);
    if (recipients.length) {
      this.mailbox.deposit(msg, recipients);
    }
  }

  private recipientIds(msg: BusMessage): string[] {
    return msg.to === '*'
      ? this.enrichAgents()
          .filter((a) => a.a2aOpen && a.id !== msg.from)
          .map((a) => a.id)
      : msg.to && msg.to !== 'hub' && msg.to !== 'ui'
        ? [msg.to]
        : [];
  }

  private lastMileTargets(ids: string[]) {
    const agents = this.enrichAgents();
    return ids.map((id) => {
      const a = agents.find((x) => x.id === id);
      return {
        agentId: id,
        projectPath: a?.project,
        homeDir: a?.homeDir,
        sessionDir: a?.sessionDir || a?.transcriptPath,
        kind: a?.kind,
        parentId: a?.parentId,
      };
    });
  }

  private runLastMile(msg: BusMessage): void {
    const ids = this.recipientIds(msg);
    if (!ids.length) return;
    const wake =
      msg.payload && typeof msg.payload === 'object' && 'wake' in msg.payload
        ? (msg.payload as { wake?: {
            changed?: string[];
            verified?: string[];
            risk?: string[];
            next?: string[];
          } }).wake
        : undefined;
    const results = deliverLastMile(
      this.paths,
      msg,
      this.lastMileTargets(ids),
      wake
    );
    for (const r of results) {
      if (r.ok) {
        this.activityLedger.append({
          kind: 'wake',
          from: msg.from,
          to: r.agentId,
          summary: r.wake?.summary,
          files: r.wake?.changed,
          meta: { wakeFile: r.wakeFile },
        });
      }
    }
  }

  private fanoutBusMessage(msg: BusMessage): void {
    const targets =
      msg.to === '*'
        ? Array.from(this.wsClients.entries()).filter(
            ([id]) => id !== msg.from && isA2aOpen(id, this.paths)
          )
        : ([[msg.to, this.wsClients.get(msg.to)]] as Array<
            [string, WebSocket | undefined]
          >);

    for (const [id, ws] of targets) {
      if (!ws || ws.readyState !== WebSocket.OPEN) continue;
      if (id === msg.from) continue;
      if (msg.to !== '*' && !isA2aOpen(id, this.paths)) continue;
      HubRPC.sendRequest(ws, {
        jsonrpc: '2.0',
        method: 'a2a.message',
        params: msg,
      });
    }
  }
}

export function createLocalHub(
  options?: ConstructorParameters<typeof LocalHub>[0]
): LocalHub {
  return new LocalHub(options);
}
