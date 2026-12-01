import type { Agent } from '../api';
import type { TFunction } from '../i18n';

export function peerHost(a: Agent): string {
  const root = a.parentId || (a.kind === 'session' ? '' : a.id);
  if (root === 'claude-code') return 'Claude';
  if (root === 'cursor') return 'Cursor';
  if (root === 'codex') return 'Codex';
  if (root === 'openclaw') return 'OpenClaw';
  if (a.parentId) return a.parentId;
  if (a.kind === 'session') return 'Session';
  return 'Runtime';
}

export function peerTitle(a: Agent): string {
  if (a.kind === 'session') {
    const title = (a.title || a.name || '').trim();
    return title || a.name;
  }
  return a.name;
}

export function peerShortId(id: string): string {
  const last = id.split(':').pop() || id;
  return last.length > 10 ? last.slice(0, 8) : last;
}

const CAP_NOISE = new Set(['mcp', 'skills', 'sessions', 'ide', 'cli']);

export function peerCaps(a: Agent): string[] {
  return (a.capabilities || []).filter((c) => !CAP_NOISE.has(c)).slice(0, 3);
}

export function peerRank(a: Agent): number {
  if (a.wsConnected) return 0;
  if (a.a2aOpen) return 1;
  if (a.presence === 'running' || a.presence === 'connected') return 2;
  return 3;
}

export function presenceLabel(p: string, t: TFunction): string {
  switch (p) {
    case 'connected':
      return t('presence.connected');
    case 'running':
      return t('presence.running');
    case 'installed':
      return t('presence.installed');
    default:
      return p;
  }
}

export function agentStatusLabel(
  a: { presence: string; a2aOpen?: boolean; wsConnected?: boolean },
  t: TFunction
): string {
  if (a.wsConnected) return t('presence.liveWs');
  if (a.presence === 'running') return t('presence.running');
  if (a.a2aOpen) return t('presence.onFabric');
  return presenceLabel(a.presence, t);
}
