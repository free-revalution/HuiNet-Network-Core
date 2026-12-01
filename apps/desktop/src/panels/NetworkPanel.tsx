import type { Agent, HubStatus } from '../api';
import type { TFunction } from '../i18n';
import { TopoIcon, type TopoMode } from './TopoIcon';

type IntentDoc = {
  id: string;
  goal: string;
  status: string;
};

type TrafficReport = {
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
    id: string;
    topology: string;
    from: string;
    to: string | string[];
    tokens: number;
    hops: number;
    at: number;
  }>;
};

type Props = {
  t: TFunction;
  status: HubStatus | null;
  openCount: number;
  fabricAgents: Agent[];
  intents: IntentDoc[];
  trafficReport: TrafficReport | null;
  trafficTokens: number;
  tokenSum: number;
  onGoPeers: () => void;
  onGoTraffic: () => void;
  onGoIntent: () => void;
  onSelectPeer: (id: string) => void;
};

const TOPO_ORDER = ['unicast', 'fanout', 'broadcast'] as const;

export function NetworkPanel({
  t,
  status,
  openCount,
  fabricAgents,
  intents,
  trafficReport,
  trafficTokens,
  tokenSum,
  onGoPeers,
  onGoTraffic,
  onGoIntent,
  onSelectPeer,
}: Props) {
  const buckets = TOPO_ORDER.map((name) => {
    const hit = trafficReport?.byTopology.find((b) => b.topology === name);
    return (
      hit || {
        topology: name,
        events: 0,
        hops: 0,
        tokens: 0,
        bytes: 0,
        tokensPerEvent: 0,
      }
    );
  });
  const maxTokens = Math.max(1, ...buckets.map((b) => b.tokens));

  return (
    <div className="panel dashboard-panel">
      <p className="muted insp-empty-sm">{t('dash.hint')}</p>

      <div className="topo-primer topo-primer-icons" aria-hidden>
        {(['unicast', 'fanout', 'broadcast'] as TopoMode[]).map((mode, i) => (
          <span key={mode} className="topo-primer-chip">
            {i > 0 ? <span className="waist-arrow">→</span> : null}
            <span className={`topo-primer-item topo-primer-${mode}`}>
              <TopoIcon mode={mode} size={28} />
              <strong>{t(`topo.${mode}` as Parameters<TFunction>[0])}</strong>
            </span>
          </span>
        ))}
      </div>

      <div className="dash-kpis">
        <button type="button" className="dash-kpi" onClick={onGoPeers}>
          <strong>
            {status?.openPeers ?? openCount}/
            {status?.inventoryCount ?? fabricAgents.length}
          </strong>
          <span>{t('dash.kpi.peers')}</span>
        </button>
        <button type="button" className="dash-kpi" onClick={onGoTraffic}>
          <strong>{trafficReport?.totals.hops ?? 0}</strong>
          <span>{t('dash.kpi.hops')}</span>
        </button>
        <button type="button" className="dash-kpi" onClick={onGoTraffic}>
          <strong>{trafficTokens || tokenSum}</strong>
          <span>{t('dash.kpi.tokens')}</span>
        </button>
        <button type="button" className="dash-kpi" onClick={onGoIntent}>
          <strong>{status?.intentCount ?? intents.length}</strong>
          <span>{t('dash.kpi.intents')}</span>
        </button>
      </div>

      <section className="topo-overview">
        <div className="topo-overview-head">
          <div className="insp-kicker">{t('dash.topoCost')}</div>
          <button type="button" className="btn ghost tiny" onClick={onGoTraffic}>
            {t('dash.seeTraffic')}
          </button>
        </div>
        <div className="topo-bars">
          {buckets.map((b) => {
            const mode = b.topology as TopoMode;
            const rel = trafficReport?.relativeToUnicast[b.topology] ?? null;
            return (
              <div key={b.topology} className="topo-row topo-row-plain">
                <span className="topo-row-label">
                  <TopoIcon mode={mode} size={22} />
                  {t(`topo.${mode}` as Parameters<TFunction>[0])}
                </span>
                <div className="topo-track">
                  <div
                    className={`topo-fill topo-${b.topology}`}
                    style={{ width: `${(b.tokens / maxTokens) * 100}%` }}
                  />
                </div>
                <span className="mono muted">
                  {b.tokens} tok
                  {mode !== 'unicast' && rel != null
                    ? ` · ×${rel.toFixed(1)}`
                    : ''}
                </span>
              </div>
            );
          })}
        </div>
        <p className="muted topo-footnote">{t('dash.topoFootnote')}</p>
      </section>

      <div className="dash-columns dash-columns-2">
        <article className="card">
          <h2>{t('dash.openPeers')}</h2>
          {fabricAgents.filter((a) => a.a2aOpen).length === 0 && (
            <p className="muted">{t('dash.noPeers')}</p>
          )}
          <div className="list">
            {fabricAgents
              .filter((a) => a.a2aOpen)
              .slice(0, 8)
              .map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className="list-row"
                  onClick={() => onSelectPeer(a.id)}
                >
                  <div className="list-main">
                    <strong>{a.name}</strong>
                    <span className="mono muted">{a.id}</span>
                  </div>
                </button>
              ))}
          </div>
        </article>
        <article className="card">
          <h2>{t('dash.recentTraffic')}</h2>
          {!trafficReport?.recent.length && (
            <p className="muted">{t('traffic.emptyHint')}</p>
          )}
          <div className="list">
            {(trafficReport?.recent || []).slice(0, 8).map((e) => (
              <button
                key={e.id}
                type="button"
                className="list-row"
                onClick={onGoTraffic}
              >
                <div className="list-main">
                  <strong>
                    <span className="tag">{e.topology}</span>{' '}
                    {e.from} →{' '}
                    {Array.isArray(e.to) ? e.to.join(',') : e.to}
                  </strong>
                  <span className="mono muted">
                    {e.tokens}t · {e.hops} hops
                  </span>
                </div>
              </button>
            ))}
          </div>
        </article>
      </div>

      <div className="card cli-hint">
        <div className="insp-kicker">{t('dash.cli')}</div>
        <p className="muted">{t('dash.cliHint')}</p>
        <pre className="code">
{`huinet demo
huinet traffic report
huinet deliver --to demo-coder,demo-researcher --text 'fanout'`}
        </pre>
      </div>
    </div>
  );
}
