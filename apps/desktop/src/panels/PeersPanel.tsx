import type { Agent, BusMessage } from '../api';
import { NetworkCanvas } from '../NetworkCanvas';
import type { TFunction } from '../i18n';
import {
  agentStatusLabel,
  peerCaps,
  peerHost,
  peerRank,
  peerShortId,
  peerTitle,
} from './peerUtils';

type Props = {
  t: TFunction;
  mode: 'directory' | 'topology';
  fabricAgents: Agent[];
  selectedId: string | null;
  peerScope: 'active' | 'all';
  operatorMode: boolean;
  busy: boolean;
  toggling: string | null;
  tokenTotals: Record<string, number>;
  tokenSum: number;
  messages: BusMessage[];
  openCount: number;
  onScope: (scope: 'active' | 'all') => void;
  onSelect: (id: string) => void;
  onToggleA2a: (agent: Agent, open: boolean) => void;
};

export function PeersPanel({
  t,
  mode,
  fabricAgents,
  selectedId,
  peerScope,
  operatorMode,
  busy,
  toggling,
  tokenTotals,
  tokenSum,
  messages,
  openCount,
  onScope,
  onSelect,
  onToggleA2a,
}: Props) {
  if (mode === 'topology') {
    return (
      <div className="fabric-wrap">
        <NetworkCanvas
          agents={fabricAgents}
          selectedId={selectedId}
          messages={messages}
          tokenTotals={tokenTotals}
          tokenSum={tokenSum}
          openCount={openCount}
          t={t}
          onSelect={onSelect}
          onToggle={(agent, open) => onToggleA2a(agent, open)}
        />
      </div>
    );
  }

  return (
    <div className="panel peers-panel">
      <div className="peers-toolbar">
        <p className="muted insp-empty-sm">{t('dir.hint')}</p>
        <div className="peers-scope">
          <button
            type="button"
            className={`btn ghost tiny ${peerScope === 'active' ? 'on' : ''}`}
            onClick={() => onScope('active')}
          >
            {t('dir.scopeActive')}
          </button>
          <button
            type="button"
            className={`btn ghost tiny ${peerScope === 'all' ? 'on' : ''}`}
            onClick={() => onScope('all')}
          >
            {t('dir.scopeAll', { n: fabricAgents.length })}
          </button>
        </div>
      </div>
      {fabricAgents.length === 0 && (
        <p className="empty">{t('dir.empty')}</p>
      )}
      <div className="peer-list">
        {[...fabricAgents]
          .filter((a) =>
            peerScope === 'all'
              ? true
              : Boolean(
                  a.a2aOpen ||
                    a.wsConnected ||
                    a.presence === 'running' ||
                    a.presence === 'connected'
                )
          )
          .sort(
            (a, b) =>
              peerRank(a) - peerRank(b) || a.name.localeCompare(b.name)
          )
          .map((a) => {
            const tok = tokenTotals[a.id] || 0;
            const caps = peerCaps(a);
            return (
              <div
                key={a.id}
                role="button"
                tabIndex={0}
                className={`peer-card ${selectedId === a.id ? 'on' : ''} ${a.a2aOpen ? 'open' : ''}`}
                onClick={() => onSelect(a.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(a.id);
                  }
                }}
                title={a.id}
              >
                <span
                  className={`peer-status ${a.a2aOpen ? 'open' : ''} ${a.wsConnected ? 'live' : ''}`}
                  title={agentStatusLabel(a, t)}
                  aria-hidden
                />
                <div className="peer-body">
                  <div className="peer-card-head">
                    <span className="peer-host">{peerHost(a)}</span>
                    {a.project ? (
                      <span className="peer-project">{a.project}</span>
                    ) : null}
                    <span className="peer-head-spacer" />
                    <span className="peer-stat mono">
                      {tok > 0
                        ? `${tok > 999 ? `${Math.round(tok / 1000)}k` : tok}t`
                        : ''}
                    </span>
                    <span
                      className={`peer-state ${a.a2aOpen ? 'open' : ''}`}
                    >
                      {agentStatusLabel(a, t)}
                    </span>
                  </div>
                  <div className="peer-title">{peerTitle(a)}</div>
                  <div className="peer-meta">
                    <span className="mono muted">
                      {a.kind === 'session' ? 'session' : 'runtime'}
                      {' · '}
                      {peerShortId(a.id)}
                    </span>
                    {caps.length > 0 && (
                      <span className="cap-row">
                        {caps.map((c) => (
                          <span key={c} className="tag">
                            {c}
                          </span>
                        ))}
                      </span>
                    )}
                  </div>
                </div>
                {operatorMode && (
                  <span className="peer-actions">
                    <button
                      type="button"
                      className="btn ghost tiny"
                      disabled={busy || toggling === a.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleA2a(a, !a.a2aOpen);
                      }}
                    >
                      {a.a2aOpen ? t('dir.leave') : t('dir.join')}
                    </button>
                  </span>
                )}
              </div>
            );
          })}
      </div>
      {!operatorMode && (
        <p className="muted insp-empty-sm">{t('dash.readOnly')}</p>
      )}
    </div>
  );
}
