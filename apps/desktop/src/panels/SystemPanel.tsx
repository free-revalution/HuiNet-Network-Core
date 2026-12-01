import type { DoctorResult, HubStatus } from '../api';
import type { TFunction } from '../i18n';

type Props = {
  t: TFunction;
  status: HubStatus | null;
  doctor: DoctorResult | null;
  mcpSnippet: string;
  apiBase: string;
  busy: boolean;
  onDoctor: () => void;
};

export function SystemPanel({
  t,
  status,
  doctor,
  mcpSnippet,
  apiBase,
  busy,
  onDoctor,
}: Props) {
  return (
    <div className="panel system">
      <article className="card">
        <h2>{t('sys.hub')}</h2>
        <dl className="kv">
          <div>
            <dt>HTTP</dt>
            <dd className="mono">{status?.httpUrl || apiBase}</dd>
          </div>
          <div>
            <dt>WS</dt>
            <dd className="mono">{status?.wsUrl || '—'}</dd>
          </div>
          <div>
            <dt>PID</dt>
            <dd>{status?.pid ?? '—'}</dd>
          </div>
        </dl>
      </article>
      <article className="card">
        <div className="card-head">
          <h2>{t('sys.doctor')}</h2>
          <button className="btn ghost" disabled={busy} onClick={onDoctor}>
            {t('common.check')}
          </button>
        </div>
        {doctor ? (
          <ul className="checks">
            {doctor.checks.map((c) => (
              <li key={c.name}>
                <span className={c.pass ? 'ok' : 'bad'}>
                  {c.pass ? '✓' : '✗'}
                </span>
                {c.name}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{t('sys.runCheck')}</p>
        )}
      </article>
      <article className="card">
        <h2>{t('sys.mcp')}</h2>
        <p className="muted">{t('sys.mcpHint')}</p>
        <pre className="code">{mcpSnippet || '—'}</pre>
      </article>
    </div>
  );
}
