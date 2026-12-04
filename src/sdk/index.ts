/**
 * @huinet/network/sdk — embeddable client for local Hub.
 */

export {
  HuiNetClient,
  createHuiNetClient,
} from './client';
export type { HuiNetClientOptions } from './client';
export type { PresenceRecord, LeaseRecord } from '../hub/presence';
export type { LedgerEvent, LedgerKind } from '../hub/activity-ledger';

export {
  textMessage,
  taskFromDeliver,
} from '../protocol/a2a-shapes';
export type {
  A2aPart,
  A2aMessage,
  A2aTask,
  A2aTaskState,
  A2aAgentCardSlim,
} from '../protocol/a2a-shapes';

export {
  WAKE_SCHEMA_VERSION,
  createWakeDoc,
  formatWakeMarkdown,
  parseWakeDoc,
} from '../protocol/wake';
export type { WakeDoc } from '../protocol/wake';
