import type { TFunction } from '../i18n';

type PlaneEntry = {
  id: string;
  kind: string;
  text: string;
  agentId?: string;
  intentId?: string;
};

type PlaneKind = 'claim' | 'evidence' | 'decision' | 'critique';

type Props = {
  t: TFunction;
  operatorMode: boolean;
  busy: boolean;
  planeKind: PlaneKind;
  planeText: string;
  planeEntries: PlaneEntry[];
  onKind: (k: PlaneKind) => void;
  onText: (v: string) => void;
  onPost: () => void;
};

export function PlanePanel({
  t,
  operatorMode,
  busy,
  planeKind,
  planeText,
  planeEntries,
  onKind,
  onText,
  onPost,
}: Props) {
  return (
    <div className="panel">
      <p className="muted insp-empty-sm">{t('plane.hint')}</p>
      {operatorMode ? (
        <div className="compose-block">
          <select
            className="field"
            value={planeKind}
            onChange={(e) => onKind(e.target.value as PlaneKind)}
          >
            <option value="claim">claim</option>
            <option value="evidence">evidence</option>
            <option value="decision">decision</option>
            <option value="critique">critique</option>
          </select>
          <input
            className="field"
            placeholder={t('plane.title')}
            value={planeText}
            onChange={(e) => onText(e.target.value)}
          />
          <button
            className="btn"
            disabled={busy || !planeText.trim()}
            onClick={onPost}
          >
            {t('plane.post')}
          </button>
        </div>
      ) : (
        <p className="muted insp-empty-sm">{t('dash.readOnly')}</p>
      )}
      {planeEntries.length === 0 && (
        <p className="muted">{t('plane.empty')}</p>
      )}
      <div className="list">
        {planeEntries.map((e) => (
          <div key={e.id} className="list-row">
            <div className="list-main">
              <strong>
                <span className="tag">{e.kind}</span> {e.text}
              </strong>
              <span className="mono muted">
                {e.agentId || '—'}
                {e.intentId ? ` · ${e.intentId}` : ''}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
