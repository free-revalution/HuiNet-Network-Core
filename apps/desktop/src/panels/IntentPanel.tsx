import type { TFunction } from '../i18n';

type IntentDoc = {
  id: string;
  goal: string;
  capabilities: string[];
  status: string;
};

type ResolveHit = {
  agentId: string;
  name: string;
  score: number;
  reasons: string[];
};

type Props = {
  t: TFunction;
  operatorMode: boolean;
  busy: boolean;
  intentGoal: string;
  intentCaps: string;
  intents: IntentDoc[];
  activeIntentId: string | null;
  resolveHits: ResolveHit[];
  onGoal: (v: string) => void;
  onCaps: (v: string) => void;
  onSelectIntent: (id: string) => void;
  onPublish: () => void;
  onResolve: () => void;
  onDeliver: () => void;
};

export function IntentPanel({
  t,
  operatorMode,
  busy,
  intentGoal,
  intentCaps,
  intents,
  activeIntentId,
  resolveHits,
  onGoal,
  onCaps,
  onSelectIntent,
  onPublish,
  onResolve,
  onDeliver,
}: Props) {
  return (
    <div className="panel">
      <p className="muted insp-empty-sm">{t('intent.hint')}</p>
      {operatorMode ? (
        <div className="compose-block">
          <input
            className="field"
            placeholder={t('intent.goal')}
            value={intentGoal}
            onChange={(e) => onGoal(e.target.value)}
          />
          <input
            className="field"
            placeholder={t('intent.caps')}
            value={intentCaps}
            onChange={(e) => onCaps(e.target.value)}
          />
          <div className="row wrap">
            <button
              className="btn"
              disabled={busy || !intentGoal.trim()}
              onClick={onPublish}
            >
              {t('intent.publish')}
            </button>
            <button className="btn ghost" disabled={busy} onClick={onResolve}>
              {t('intent.resolve')}
            </button>
            <button
              className="btn ghost"
              disabled={busy || !resolveHits.length}
              onClick={onDeliver}
            >
              {t('intent.deliver')}
            </button>
          </div>
        </div>
      ) : (
        <p className="muted insp-empty-sm">{t('dash.readOnly')}</p>
      )}

      {intents.length === 0 && (
        <p className="muted">{t('intent.empty')}</p>
      )}
      <div className="list">
        {intents.map((doc) => (
          <button
            key={doc.id}
            type="button"
            className={`list-row ${activeIntentId === doc.id ? 'on' : ''}`}
            onClick={() => onSelectIntent(doc.id)}
          >
            <div className="list-main">
              <strong>{doc.goal}</strong>
              <span className="mono muted">
                {doc.status} · {(doc.capabilities || []).join(', ') || '—'}
              </span>
            </div>
          </button>
        ))}
      </div>

      {resolveHits.length > 0 && (
        <div className="list" style={{ marginTop: 16 }}>
          <div className="insp-kicker">{t('intent.resolve')}</div>
          {resolveHits.map((h) => (
            <div key={h.agentId} className="list-row">
              <div className="list-main">
                <strong>
                  {h.name}{' '}
                  <span className="mono muted">score {h.score}</span>
                </strong>
                <span className="muted">{h.reasons.join(' · ')}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
