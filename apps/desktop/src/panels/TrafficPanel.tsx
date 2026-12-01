import type { Agent } from '../api';
import type { TFunction } from '../i18n';
import { TopoIcon, type TopoMode } from './TopoIcon';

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
  operatorMode: boolean;
  busy: boolean;
  trafficReport: TrafficReport | null;
  fabricAgents: Agent[];
  busTo: string;
  busText: string;
  onBusTo: (v: string) => void;
  onBusText: (v: string) => void;
  onSend: () => void;
};

const TOPO_ORDER: TopoMode[] = ['unicast', 'fanout', 'broadcast'];

function shortPeer(id: string): string {
  if (id === '*') return '*';
  const leaf = id.includes(':') ? id.split(':').pop() || id : id;
  return leaf.length > 18 ? `${leaf.slice(0, 17)}…` : leaf;
}

function formatTargets(to: string | string[]): string {
  if (Array.isArray(to)) return to.map(shortPeer).join('、');
  return shortPeer(to);
}

export function TrafficPanel({
  t,
  operatorMode,
  busy,
  trafficReport,
  fabricAgents,
  busTo,
  busText,
  onBusTo,
  onBusText,
  onSend,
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
  const hasTraffic = (trafficReport?.totals.events ?? 0) > 0;

  return (
    <div className="panel traffic-panel">
      <p className="muted insp-empty-sm">{t('traffic.networkHint')}</p>

      {trafficReport && (
        <div className="dash-kpis dash-kpis-3">
          <div className="dash-kpi static">
            <strong>{trafficReport.totals.events}</strong>
            <span>{t('traffic.kpi.events')}</span>
          </div>
          <div className="dash-kpi static">
            <strong>{trafficReport.totals.hops}</strong>
            <span>{t('traffic.kpi.hops')}</span>
          </div>
          <div className="dash-kpi static">
            <strong>{trafficReport.totals.tokens}</strong>
            <span>{t('traffic.kpi.tokens')}</span>
          </div>
        </div>
      )}

      <div className="insp-kicker">{t('traffic.byTopology')}</div>
      <div className="topo-cards">
        {buckets.map((b) => {
          const mode = b.topology as TopoMode;
          const rel = trafficReport?.relativeToUnicast[b.topology] ?? null;
          const pct = hasTraffic ? (b.tokens / maxTokens) * 100 : 0;
          return (
            <article key={b.topology} className={`topo-card topo-card-${mode}`}>
              <div className="topo-card-icon">
                <TopoIcon mode={mode} size={44} />
              </div>
              <div className="topo-card-body">
                <div className="topo-card-title">
                  <strong>{t(`topo.${mode}` as Parameters<TFunction>[0])}</strong>
                  <span className="mono muted">{mode}</span>
                </div>
                <div className="topo-card-stats">
                  <div>
                    <em>{b.tokens}</em>
                    <span>{t('traffic.card.tokens')}</span>
                  </div>
                  <div>
                    <em>{b.hops}</em>
                    <span>{t('traffic.card.deliveries')}</span>
                  </div>
                </div>
                <div className="topo-card-rel">
                  {mode === 'unicast'
                    ? t('traffic.card.baseline')
                    : rel != null
                      ? t('traffic.card.costlier', {
                          n: rel.toFixed(1),
                        })
                      : t('traffic.card.noCompare')}
                </div>
                <div className="topo-track">
                  <div
                    className={`topo-fill topo-${mode}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <p className="muted topo-footnote">{t('traffic.relHint')}</p>

      {operatorMode ? (
        <div className="row" style={{ marginTop: 12 }}>
          <select
            className="field"
            value={busTo}
            onChange={(e) => onBusTo(e.target.value)}
          >
            <option value="*">{t('common.broadcast')}</option>
            {fabricAgents
              .filter((a) => a.a2aOpen)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
          </select>
          <input
            className="field grow"
            placeholder={t('traffic.sendPlaceholder')}
            value={busText}
            onChange={(e) => onBusText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onSend();
            }}
          />
          <button className="btn" disabled={busy} onClick={onSend}>
            {t('common.send')}
          </button>
        </div>
      ) : (
        <p className="muted insp-empty-sm">{t('dash.readOnly')}</p>
      )}

      <div className="insp-kicker" style={{ marginTop: 16 }}>
        {t('traffic.recent')}
      </div>
      <div className="traffic-story">
        {(trafficReport?.recent || []).map((e) => {
          const mode = (
            TOPO_ORDER.includes(e.topology as TopoMode)
              ? e.topology
              : 'unicast'
          ) as TopoMode;
          return (
            <div key={e.id} className="traffic-story-row">
              <TopoIcon mode={mode} size={28} className="traffic-story-icon" />
              <div className="traffic-story-main">
                <strong>
                  {shortPeer(e.from)} → {formatTargets(e.to)}
                </strong>
                <span className="muted">
                  {t(`topo.${mode}` as Parameters<TFunction>[0])}
                  {' · '}
                  {t('traffic.story.meta', {
                    tokens: e.tokens,
                    hops: e.hops,
                  })}
                </span>
              </div>
            </div>
          );
        })}
        {!hasTraffic && (
          <div className="empty">{t('traffic.emptyHint')}</div>
        )}
      </div>
    </div>
  );
}
