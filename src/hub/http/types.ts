import type * as http from 'http';
import type { HuiNetPaths, HubConfig } from '../../paths';
import type { ContextStore } from '../../context';
import type { AgentDirectory } from '../directory';
import type { MessageBus } from '../bus';
import type { Mailbox } from '../mailbox';
import type { TaskBoard } from '../tasks';
import type { FabricBriefStore } from '../brief';
import type { IntentStore } from '../intent-store';
import type { PlaneStore } from '../plane-store';
import type { TrafficLedger } from '../traffic';
import type { PresenceStore } from '../presence';
import type { ActivityLedger } from '../activity-ledger';
import type { DeliverInput, DeliverOutcome } from '../deliver';
import type { EnrichedAgent, LocalHubStatus } from '../LocalHub';

export interface HubHttpHost {
  paths: HuiNetPaths;
  config: HubConfig;
  token: string;
  bus: MessageBus;
  mailbox: Mailbox;
  tasks: TaskBoard;
  brief: FabricBriefStore;
  intents: IntentStore;
  plane: PlaneStore;
  traffic: TrafficLedger;
  presence: PresenceStore;
  ledger: ActivityLedger;
  context: ContextStore;
  directory: AgentDirectory;

  json(res: http.ServerResponse, status: number, body: unknown): void;
  readBody(req: http.IncomingMessage): Promise<string>;
  getStatus(): LocalHubStatus;
  enrichAgents(): EnrichedAgent[];
  refreshInventory(): Promise<unknown>;
  seedDemoPeers(options?: { open?: boolean }): unknown;
  connectAllSupported(): unknown;
  disconnectAll(): unknown;
  hubUrls(): { httpUrl: string; wsUrl: string };
  deliverNetwork(body: DeliverInput): DeliverOutcome;
  buildMcpConfigSnippet(): Record<string, unknown>;
  runDoctor(): unknown;
  findUiRoot(): string | null;
  findUiIndex(): string | null;
}
