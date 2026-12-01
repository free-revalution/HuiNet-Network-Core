import type { Agent } from '../api';
import type { TFunction } from '../i18n';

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

const TOPO_ORDER = ['unicast', 'fanout', 'broadcast'] as const;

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
    <div className="panel">
      <p className="muted insp-empty-sm">{t('traffic.networkHint')}</p>

      <div className="topo-primer" aria-hidden>
        <span className="topo-primer-item">
          <strong>unicast</strong>
          <em>{t('topo.unicast')}</em>
        </span>
        <span className="waist-arrow">→</span>
        <span className="topo-primer-item">
          <strong>fanout</strong>
          <em>{t('topo.fanout')}</em>
        </span>
        <span className="waist-arrow">→</span>
        <span className="topo-primer-item">
          <strong>broadcast</strong>
          <em>{t('topo.broadcast')}</em>
        </span>
      </div>

      {trafficReport && (
        <div className="dash-kpis">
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
          <div className="dash-kpi static">
            <strong>{trafficReport.totals.bytes}</strong>
            <span>{t('traffic.kpi.bytes')}</span>
          </div>
        </div>
      )}

      <div className="topo-bars">
        <div className="insp-kicker">{t('traffic.byTopology')}</div>
        {buckets.map((b) => {
          const rel = trafficReport?.relativeToUnicast[b.topology] ?? null;
          return (
            <div key={b.topology} className="topo-row">
              <span className="mono">{b.topology}</span>
              <div className="topo-track">
                <div
                  className={`topo-fill topo-${b.topology}`}
                  style={{
                    width: hasTraffic
                      ? `${(b.tokens / maxTokens) * 100}%`
                      : '0%',
                  }}
                />
              </div>
              <span className="mono muted">
                {b.tokens}t · {b.hops}h · {b.events}e
                {rel != null ? ` · ×${rel.toFixed(2)}` : ''}
              </span>
            </div>
          );
        })}
        <p className="muted topo-footnote">{t('traffic.relHint')}</p>
      </div>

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
      <div className="traffic">
        {(trafficReport?.recent || []).map((e) => (
          <div key={e.id} className="traffic-row">
            <span className={`tag topo-tag topo-${e.topology}`}>
              {e.topology}
            </span>
            <span className="mono muted">{e.tokens}t</span>
            <span className="mono">
              {e.from} → {Array.isArray(e.to) ? e.to.join(',') : e.to}
            </span>
            <span className="muted">{e.hops} hops</span>
          </div>
        ))}
        {!hasTraffic && (
          <div className="empty">{t('traffic.emptyHint')}</div>
        )}
      </div>
    </div>
  );
}
