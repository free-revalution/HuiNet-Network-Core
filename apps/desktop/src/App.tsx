import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  api,
  type Agent,
  type BusMessage,
  type DoctorResult,
  type HubStatus,
  API_BASE,
} from './api';
import {
  createT,
  loadLocale,
  saveLocale,
  type Locale,
  type TFunction,
} from './i18n';
import { IntentPanel } from './panels/IntentPanel';
import { NetworkPanel } from './panels/NetworkPanel';
import { PeersPanel } from './panels/PeersPanel';
import { PlanePanel } from './panels/PlanePanel';
import { SystemPanel } from './panels/SystemPanel';
import { TrafficPanel } from './panels/TrafficPanel';
import { agentStatusLabel, presenceLabel } from './panels/peerUtils';

/** Observer layers — topology & traffic first, then intent/plane. */
type Layer = 'network' | 'peers' | 'intent' | 'plane' | 'traffic' | 'system';

const NAV_IDS: Layer[] = [
  'network',
  'peers',
  'traffic',
  'intent',
  'plane',
];

function navItems(t: TFunction) {
  return NAV_IDS.map((id) => ({
    id,
    label: t(`nav.${id}` as Parameters<TFunction>[0]),
    hint: t(`nav.${id}.hint` as Parameters<TFunction>[0]),
  }));
}

export default function App() {
  const [locale, setLocale] = useState<Locale>(() => loadLocale());
  const t = useMemo(() => createT(locale), [locale]);
  const nav = useMemo(() => navItems(t), [t]);

  const [layer, setLayer] = useState<Layer>('network');
  const [operatorMode, setOperatorMode] = useState(() => {
    try {
      return localStorage.getItem('huinet.operator') === '1';
    } catch {
      return false;
    }
  });
  const toggleOperator = () => {
    setOperatorMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('huinet.operator', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [status, setStatus] = useState<HubStatus | null>(null);
  const [messages, setMessages] = useState<BusMessage[]>([]);
  const [tokenTotals, setTokenTotals] = useState<Record<string, number>>({});
  const [tokenSum, setTokenSum] = useState(0);
  const bootstrappedScan = useRef(false);
  const doctorOnce = useRef(false);
  const selectedIdRef = useRef<string | null>(null);
  const [doctor, setDoctor] = useState<DoctorResult | null>(null);
  const [mcpSnippet, setMcpSnippet] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);
  const [busTo, setBusTo] = useState('*');
  const [busText, setBusText] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [sidebarFilter, setSidebarFilter] = useState('');
  const [agentsOpen, setAgentsOpen] = useState(true);
  const [networkMode, setNetworkMode] = useState<'directory' | 'topology'>(
    () => {
      try {
        const saved = localStorage.getItem('huinet.network.mode');
        if (saved === 'directory') return 'directory';
        return 'topology';
      } catch {
        return 'topology';
      }
    }
  );
  const [peerScope, setPeerScope] = useState<'active' | 'all'>('active');
  const [intents, setIntents] = useState<
    Array<{
      id: string;
      goal: string;
      capabilities: string[];
      status: string;
      project?: string;
      createdAt: number;
    }>
  >([]);
  const [intentGoal, setIntentGoal] = useState('');
  const [intentCaps, setIntentCaps] = useState('');
  const [resolveHits, setResolveHits] = useState<
    Array<{ agentId: string; name: string; score: number; reasons: string[] }>
  >([]);
  const [activeIntentId, setActiveIntentId] = useState<string | null>(null);
  const [planeEntries, setPlaneEntries] = useState<
    Array<{
      id: string;
      kind: string;
      text: string;
      agentId?: string;
      intentId?: string;
      createdAt: number;
    }>
  >([]);
  const [planeKind, setPlaneKind] = useState<
    'claim' | 'evidence' | 'decision' | 'critique'
  >('claim');
  const [planeText, setPlaneText] = useState('');
  const [trafficReport, setTrafficReport] = useState<{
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
  } | null>(null);
  const [lastMile, setLastMile] = useState<{
    agentId: string;
    dir: string;
    wake: string;
    inbox: string;
  } | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(() => {
    try {
      return localStorage.getItem('huinet.inspector.open') !== '0';
    } catch {
      return true;
    }
  });

  const toggleInspector = () => {
    setInspectorOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('huinet.inspector.open', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const switchLocale = (next: Locale) => {
    setLocale(next);
    saveLocale(next);
  };

  selectedIdRef.current = selectedId;

  const refresh = useCallback(async () => {
    try {
      setError(null);
      let s = await api.status().catch(() => null);
      let agentsRes = await api.agents().catch(() => ({ agents: [] as Agent[] }));
      // One-shot bootstrap scan only — never hammer /scan every poll
      if (!agentsRes.agents?.length && !bootstrappedScan.current) {
        await new Promise((r) => setTimeout(r, 250));
        s = (await api.status().catch(() => s)) || s;
        agentsRes = await api.agents().catch(() => ({ agents: [] as Agent[] }));
      }
      if (!agentsRes.agents?.length && !bootstrappedScan.current) {
        bootstrappedScan.current = true;
        try {
          agentsRes = await api.scan();
          s = (await api.status().catch(() => s)) || s;
        } catch {
          // ignore — user can Scan manually
        }
      } else if (agentsRes.agents?.length) {
        bootstrappedScan.current = true;
      }
      const bus = await api.busMessages().catch(
        (): import('./api').BusSnapshot => ({
          messages: [],
          tokenTotals: {},
          tokenSum: 0,
        })
      );
      if (!s) throw new Error('Hub status unavailable');
      setStatus(s);
      setAgents(agentsRes.agents);
      setMessages(bus.messages);
      // Prefer hub-authored ledger totals (same accounting as traffic report)
      setTokenTotals(bus.tokenTotals || {});
      setTokenSum(bus.tokenSum || 0);
      setOffline(false);
      if (!selectedIdRef.current && agentsRes.agents[0]) {
        setSelectedId(agentsRes.agents[0].id);
      }
      if (!doctorOnce.current) {
        doctorOnce.current = true;
        void api.doctor().then(setDoctor).catch(() => null);
      }
    } catch (err) {
      setOffline(true);
      setStatus(null);
      setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = setInterval(() => void refresh(), 4000);
    return () => clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    if (offline) return;
    const loadWaist = () => {
      if (layer === 'network' || layer === 'intent') {
        void api
          .intents()
          .then((r) => setIntents(r.intents))
          .catch((e) => setError((e as Error).message));
      }
      if (layer === 'network' || layer === 'plane') {
        void api
          .plane()
          .then((r) => setPlaneEntries(r.entries))
          .catch((e) => setError((e as Error).message));
      }
      if (layer === 'network' || layer === 'traffic') {
        void api
          .traffic(40)
          .then((r) => setTrafficReport(r))
          .catch(() => null);
      }
    };
    loadWaist();
    const timer = setInterval(loadWaist, 4000);
    return () => clearInterval(timer);
  }, [layer, offline]);

  useEffect(() => {
    if (offline || layer !== 'system') return;
    void Promise.all([
      api.mcpConfig().catch(() => null),
      api.doctor().catch(() => null),
    ]).then(([cfg, doc]) => {
      if (cfg) setMcpSnippet(JSON.stringify(cfg, null, 2));
      if (doc) setDoctor(doc);
    });
  }, [layer, offline]);

  const selected = useMemo(
    () => agents.find((a) => a.id === selectedId) || null,
    [agents, selectedId]
  );

  useEffect(() => {
    if (!selectedId || !inspectorOpen) {
      setLastMile(null);
      return;
    }
    let cancelled = false;
    void api
      .lastmile(selectedId)
      .then((r) => {
        if (!cancelled) setLastMile(r);
      })
      .catch(() => {
        if (!cancelled) setLastMile(null);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId, inspectorOpen]);

  const relatedBus = useMemo(() => {
    if (!selected) return [];
    const ids = new Set(
      [selected.id, selected.parentId].filter(Boolean) as string[]
    );
    return messages
      .filter((m) => ids.has(m.from) || ids.has(m.to))
      .slice(0, 8);
  }, [messages, selected]);

  const fabricAgents = useMemo(() => {
    const parentsWithSessions = new Set(
      agents
        .filter((a) => a.kind === 'session' && a.parentId)
        .map((a) => a.parentId!)
    );
    return agents.filter(
      (a) => a.kind === 'session' || !parentsWithSessions.has(a.id)
    );
  }, [agents]);
  const openCount = fabricAgents.filter((a) => a.a2aOpen).length;
  const filteredAgents = useMemo(() => {
    const q = sidebarFilter.trim().toLowerCase();
    if (!q) return fabricAgents;
    return fabricAgents.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        (a.title || '').toLowerCase().includes(q) ||
        (a.project || '').toLowerCase().includes(q)
    );
  }, [fabricAgents, sidebarFilter]);
  const onFabricAgents = useMemo(
    () => filteredAgents.filter((a) => a.a2aOpen),
    [filteredAgents]
  );
  const idleAgents = useMemo(
    () => filteredAgents.filter((a) => !a.a2aOpen),
    [filteredAgents]
  );
  const doctorPass = doctor?.checks.filter((c) => c.pass).length ?? 0;
  const doctorTotal = doctor?.checks.length ?? 0;

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  async function onScan() {
    setBusy(true);
    try {
      const snap = await api.scan();
      setAgents(snap.agents);
      showToast(t('toast.scanned', { n: snap.agents.length }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function onConnectAll() {
    setBusy(true);
    try {
      const r = await api.connectAll();
      setAgents(r.agents);
      showToast(t('toast.joined', { n: r.opened.length }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function onDisconnectAll() {
    setBusy(true);
    try {
      const r = await api.disconnectAll();
      setAgents(r.agents);
      showToast(t('toast.left', { n: r.closed.length }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function onToggleA2a(agent: Agent, open: boolean) {
    setToggling(agent.id);
    try {
      const r = await api.setA2aOpen(agent.id, open);
      setAgents((prev) =>
        prev.map((a) => (a.id === agent.id ? { ...a, ...r.agent } : a))
      );
      showToast(open ? t('toast.peerJoined') : t('toast.peerLeft'));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setToggling(null);
    }
  }

  async function onSend() {
    if (!busText.trim()) return;
    setBusy(true);
    try {
      await api.deliver({
        to: busTo === '*' ? fabricAgents.filter((a) => a.a2aOpen).map((a) => a.id) : busTo,
        text: busText.trim(),
        from: 'ui',
      });
      setBusText('');
      showToast(t('toast.delivered'));
      const [bus, traf] = await Promise.all([
        api.busMessages(),
        api.traffic(40),
      ]);
      setMessages(bus.messages);
      setTrafficReport(traf);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function onRunDoctor() {
    setBusy(true);
    try {
      setDoctor(await api.doctor());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function handleSelect(id: string) {
    setSelectedId(id);
    if (layer === 'system') setLayer('peers');
  }

  function agentRow(a: Agent) {
    const tok = tokenTotals[a.id] || 0;
    return (
      <div
        key={a.id}
        className={`sb-row ${selectedId === a.id ? 'active' : ''}`}
        onClick={() => handleSelect(a.id)}
      >
        {selectedId === a.id && <span className="sb-active-dot" />}
        <span className="sb-row-main">
          <span className="sb-row-title">
            {a.kind === 'session' ? a.title || a.name : a.name}
          </span>
          <span className="sb-row-sub">
            {a.kind === 'session'
              ? [a.parentId, a.project, agentStatusLabel(a, t)]
                  .filter(Boolean)
                  .join(' · ')
              : agentStatusLabel(a, t)}
          </span>
        </span>
        <span className="sb-row-time">
          {tok > 0 ? `${tok > 999 ? `${Math.round(tok / 1000)}k` : tok}t` : ''}
        </span>
        <label className="switch compact" onClick={(e) => e.stopPropagation()}>
          <input
            type="checkbox"
            checked={Boolean(a.a2aOpen)}
            disabled={toggling === a.id || busy}
            onChange={(e) => void onToggleA2a(a, e.target.checked)}
          />
          <span className="slider" />
        </label>
      </div>
    );
  }

  const setMode = (mode: 'directory' | 'topology') => {
    setNetworkMode(mode);
    try {
      localStorage.setItem('huinet.network.mode', mode);
    } catch {
      // ignore
    }
  };

  return (
    <div className="app dark" lang={locale}>
      <header className="titlebar">
        <div className="titlebar-spacer" />
        <div className="titlebar-center">
          <span className={`title-live ${offline ? 'off' : ''}`}>
            {offline
              ? t('title.offline')
              : t('title.fabric', {
                  open: status?.openPeers ?? openCount,
                  total: status?.inventoryCount ?? fabricAgents.length,
                })}
          </span>
        </div>
        <div className="titlebar-actions">
          <button
            type="button"
            className={`lang-btn ${operatorMode ? 'on' : ''}`}
            title={t('dash.operatorHint')}
            onClick={toggleOperator}
          >
            {t('dash.operator')}
          </button>
          <div className="lang-switch" title={t('lang.toggle')}>
            <button
              type="button"
              className={`lang-btn ${locale === 'zh' ? 'on' : ''}`}
              onClick={() => switchLocale('zh')}
            >
              {t('lang.zh')}
            </button>
            <button
              type="button"
              className={`lang-btn ${locale === 'en' ? 'on' : ''}`}
              onClick={() => switchLocale('en')}
            >
              {t('lang.en')}
            </button>
          </div>
        </div>
      </header>

      {toast && <div className="toast">{toast}</div>}
      {error && (
        <div className="banner">
          <pre>{error}</pre>
          <button className="btn ghost" onClick={() => setError(null)}>
            {t('common.close')}
          </button>
        </div>
      )}

      {offline ? (
        <section className="offline">
          <h1>{t('offline.title')}</h1>
          <p>{t('offline.body')}</p>
          <button className="btn" onClick={() => void refresh()}>
            {t('offline.reconnect')}
          </button>
        </section>
      ) : (
        <div className="shell">
          <aside className="sidebar">
            <div className="sb-top">
              <button
                type="button"
                className="sb-action"
                disabled={busy}
                onClick={() => void onScan()}
              >
                <span className="sb-action-ico">＋</span>
                {t('sb.scanAgents')}
              </button>
              <button
                type="button"
                className="sb-action"
                disabled={busy || !agents.length}
                onClick={() => void onConnectAll()}
              >
                <span className="sb-action-ico">↻</span>
                {t('sb.joinAll')}
              </button>
              <button
                type="button"
                className={`sb-action ${layer === 'system' ? 'on' : ''}`}
                onClick={() => setLayer('system')}
              >
                <span className="sb-action-ico">⚙</span>
                {t('sb.system')}
              </button>
            </div>

            <div className="sb-scroll">
              <div className="sb-sec">
                <div className="sb-sec-h">
                  <span>{t('nav.views')}</span>
                </div>
                {nav.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`sb-row view ${layer === item.id ? 'active' : ''}`}
                    onClick={() => setLayer(item.id)}
                    title={item.hint}
                  >
                    {layer === item.id && <span className="sb-active-dot" />}
                    <span className="sb-row-main">
                      <span className="sb-row-title">{item.label}</span>
                      <span className="sb-row-sub">{item.hint}</span>
                    </span>
                  </button>
                ))}
              </div>

              <div className="sb-sec">
                <div className="sb-sec-h">
                  <button
                    type="button"
                    className="sb-sec-toggle"
                    onClick={() => setAgentsOpen((v) => !v)}
                  >
                    <span className={`chev ${agentsOpen ? 'open' : ''}`}>▸</span>
                    {t('sb.peers')}
                  </button>
                </div>
                {agentsOpen && (
                  <>
                    <input
                      id="sb-filter"
                      className="sb-filter"
                      placeholder={t('sb.filter')}
                      value={sidebarFilter}
                      onChange={(e) => setSidebarFilter(e.target.value)}
                    />
                    {onFabricAgents.length > 0 && (
                      <div className="sb-group">{t('sb.onNetwork')}</div>
                    )}
                    {onFabricAgents.map(agentRow)}
                    {idleAgents.length > 0 && (
                      <div className="sb-group">{t('sb.discovered')}</div>
                    )}
                    {idleAgents.map(agentRow)}
                    {!filteredAgents.length && (
                      <p className="sb-empty">{t('sb.emptyPeers')}</p>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="sb-bottom">
              <button
                type="button"
                className="sb-health"
                title={t('sb.doctorTitle')}
                onClick={() => {
                  setLayer('system');
                  void onRunDoctor();
                }}
              >
                <div className="sb-health-top">
                  <span>{t('sb.doctor')}</span>
                  <span
                    className={`sb-health-score ${
                      doctorTotal && doctorPass === doctorTotal ? 'ok' : ''
                    }`}
                  >
                    {doctorTotal
                      ? `${doctorPass}/${doctorTotal}`
                      : t('sb.clickCheck')}
                  </span>
                </div>
                <div className="sb-progress">
                  <div
                    className="sb-progress-bar"
                    style={{
                      width: doctorTotal
                        ? `${(doctorPass / doctorTotal) * 100}%`
                        : '0%',
                    }}
                  />
                </div>
              </button>

              <div className="sb-stats">
                <button
                  type="button"
                  className="sb-stat"
                  onClick={() => setLayer('peers')}
                >
                  <strong>{openCount}</strong>
                  <span>{t('sb.a2a')}</span>
                </button>
                <button
                  type="button"
                  className="sb-stat"
                  onClick={() => setLayer('intent')}
                >
                  <strong>{status?.intentCount ?? intents.length}</strong>
                  <span>{t('sb.intents')}</span>
                </button>
                <button
                  type="button"
                  className="sb-stat"
                  onClick={() => setLayer('traffic')}
                >
                  <strong>{trafficReport?.totals.tokens ?? tokenSum}</strong>
                  <span>{t('sb.tokens')}</span>
                </button>
              </div>

              <div className="sb-actions">
                <button
                  type="button"
                  className="sb-act"
                  disabled={busy}
                  onClick={() => void onScan()}
                >
                  {t('sb.scan')}
                </button>
                <button
                  type="button"
                  className="sb-act danger"
                  disabled={busy || openCount === 0}
                  onClick={() => void onDisconnectAll()}
                >
                  {t('sb.leaveAll')}
                </button>
              </div>
            </div>
          </aside>

          <main className="workspace">
            <div className="workspace-bar">
              <div className="workspace-tabs">
                <div className="workspace-tab on">
                  {t(`nav.${layer}` as Parameters<TFunction>[0])}
                </div>
              </div>
              <div className="workspace-actions">
                {layer === 'peers' && (
                  <>
                    <button
                      className={`btn ghost ${networkMode === 'topology' ? 'on' : ''}`}
                      onClick={() => setMode('topology')}
                    >
                      {t('dir.topology')}
                    </button>
                    <button
                      className={`btn ghost ${networkMode === 'directory' ? 'on' : ''}`}
                      onClick={() => setMode('directory')}
                    >
                      {t('dir.directory')}
                    </button>
                    {selected && (
                      <button
                        className="btn ghost"
                        disabled={busy || toggling === selected.id}
                        onClick={() =>
                          void onToggleA2a(selected, !selected.a2aOpen)
                        }
                      >
                        {selected.a2aOpen ? t('dir.leave') : t('dir.join')}
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            <div
              className={`workspace-body ${inspectorOpen ? '' : 'inspector-collapsed'}`}
            >
              <section className="stage-main">
                {layer === 'network' && (
                  <NetworkPanel
                    t={t}
                    status={status}
                    openCount={openCount}
                    fabricAgents={fabricAgents}
                    intents={intents}
                    trafficReport={trafficReport}
                    trafficTokens={trafficReport?.totals.tokens ?? 0}
                    tokenSum={tokenSum}
                    onGoPeers={() => {
                      setMode('topology');
                      setLayer('peers');
                    }}
                    onGoIntent={() => setLayer('intent')}
                    onGoTraffic={() => setLayer('traffic')}
                    onSelectPeer={(id) => {
                      setSelectedId(id);
                      setMode('topology');
                      setLayer('peers');
                    }}
                  />
                )}

                {layer === 'peers' && (
                  <PeersPanel
                    t={t}
                    mode={networkMode}
                    fabricAgents={fabricAgents}
                    selectedId={selectedId}
                    peerScope={peerScope}
                    operatorMode={operatorMode}
                    busy={busy}
                    toggling={toggling}
                    tokenTotals={tokenTotals}
                    tokenSum={tokenSum}
                    messages={messages}
                    openCount={openCount}
                    onScope={setPeerScope}
                    onSelect={handleSelect}
                    onToggleA2a={(agent, open) => void onToggleA2a(agent, open)}
                  />
                )}

                {layer === 'intent' && (
                  <IntentPanel
                    t={t}
                    operatorMode={operatorMode}
                    busy={busy}
                    intentGoal={intentGoal}
                    intentCaps={intentCaps}
                    intents={intents}
                    activeIntentId={activeIntentId}
                    resolveHits={resolveHits}
                    onGoal={setIntentGoal}
                    onCaps={setIntentCaps}
                    onSelectIntent={setActiveIntentId}
                    onPublish={() => {
                      void (async () => {
                        setBusy(true);
                        try {
                          const caps = intentCaps
                            .split(/[,\s]+/)
                            .map((s) => s.trim())
                            .filter(Boolean);
                          const doc = await api.publishIntent({
                            goal: intentGoal.trim(),
                            capabilities: caps,
                            from: 'ui',
                          });
                          setActiveIntentId(doc.id);
                          setIntentGoal('');
                          showToast(t('toast.intentPublished'));
                          const r = await api.intents();
                          setIntents(r.intents);
                        } catch (e) {
                          setError((e as Error).message);
                        } finally {
                          setBusy(false);
                        }
                      })();
                    }}
                    onResolve={() => {
                      void (async () => {
                        setBusy(true);
                        try {
                          const r = await api.resolve({
                            capabilities: intentCaps.trim() || undefined,
                            openOnly: false,
                          });
                          setResolveHits(r.hits);
                        } catch (e) {
                          setError((e as Error).message);
                        } finally {
                          setBusy(false);
                        }
                      })();
                    }}
                    onDeliver={() => {
                      void (async () => {
                        setBusy(true);
                        try {
                          const to = resolveHits
                            .slice(0, 3)
                            .map((h) => h.agentId);
                          const intent = intents.find(
                            (i) => i.id === activeIntentId
                          );
                          await api.deliver({
                            to,
                            text:
                              intent?.goal || intentGoal || 'intent deliver',
                            intentId: activeIntentId || undefined,
                            from: 'ui',
                          });
                          showToast(
                            t('toast.intentDelivered', { n: to.length })
                          );
                          const r = await api.intents();
                          setIntents(r.intents);
                        } catch (e) {
                          setError((e as Error).message);
                        } finally {
                          setBusy(false);
                        }
                      })();
                    }}
                  />
                )}

                {layer === 'plane' && (
                  <PlanePanel
                    t={t}
                    operatorMode={operatorMode}
                    busy={busy}
                    planeKind={planeKind}
                    planeText={planeText}
                    planeEntries={planeEntries}
                    onKind={setPlaneKind}
                    onText={setPlaneText}
                    onPost={() => {
                      void (async () => {
                        setBusy(true);
                        try {
                          await api.planePost({
                            kind: planeKind,
                            text: planeText.trim(),
                            intentId: activeIntentId || undefined,
                            agentId: 'ui',
                          });
                          setPlaneText('');
                          showToast(t('toast.planePosted'));
                          const r = await api.plane();
                          setPlaneEntries(r.entries);
                        } catch (e) {
                          setError((e as Error).message);
                        } finally {
                          setBusy(false);
                        }
                      })();
                    }}
                  />
                )}

                {layer === 'traffic' && (
                  <TrafficPanel
                    t={t}
                    operatorMode={operatorMode}
                    busy={busy}
                    trafficReport={trafficReport}
                    fabricAgents={fabricAgents}
                    busTo={busTo}
                    busText={busText}
                    onBusTo={setBusTo}
                    onBusText={setBusText}
                    onSend={() => void onSend()}
                  />
                )}

                {layer === 'system' && (
                  <SystemPanel
                    t={t}
                    status={status}
                    doctor={doctor}
                    mcpSnippet={mcpSnippet}
                    apiBase={API_BASE}
                    busy={busy}
                    onDoctor={() => void onRunDoctor()}
                  />
                )}
              </section>

              <aside
                className={`inspector ${inspectorOpen ? '' : 'collapsed'}`}
              >
                {inspectorOpen ? (
                  <>
                    <div className="inspector-head">
                      <span>{t('common.detail')}</span>
                      <button
                        type="button"
                        className="insp-toggle"
                        title={t('insp.collapse')}
                        onClick={toggleInspector}
                      >
                        ›
                      </button>
                    </div>
                    {selected ? (
                      <>
                        <div className="insp-kicker">
                          {selected.kind === 'session'
                            ? t('insp.session')
                            : t('insp.agent')}
                        </div>
                        <h2>
                          {selected.kind === 'session'
                            ? selected.title || selected.name
                            : selected.name}
                        </h2>
                        <p className="mono muted">{selected.id}</p>
                        <span
                          className={`pill ${selected.a2aOpen ? 'open' : ''}`}
                        >
                          {selected.wsConnected
                            ? t('presence.liveWs')
                            : selected.a2aOpen
                              ? t('presence.onFabric')
                              : presenceLabel(selected.presence, t)}
                        </span>
                        <dl className="kv">
                          <div>
                            <dt>{t('insp.mcp')}</dt>
                            <dd>
                              {selected.mcpSupported
                                ? selected.mcpWired
                                  ? t('insp.mcpWired')
                                  : t('insp.mcpReady')
                                : t('insp.mcpNone')}
                            </dd>
                          </div>
                          <div>
                            <dt>{t('insp.token')}</dt>
                            <dd className="mono">
                              {(
                                tokenTotals[selected.id] || 0
                              ).toLocaleString()}{' '}
                              t
                            </dd>
                          </div>
                        </dl>
                        {lastMile && (
                          <div className="lastmile-box">
                            <div className="lastmile-label">
                              {t('insp.lastmile')}
                            </div>
                            <div className="lastmile-path" title={lastMile.wake}>
                              {lastMile.wake}
                            </div>
                            <div
                              className="lastmile-path"
                              title={lastMile.inbox}
                            >
                              {lastMile.inbox}
                            </div>
                          </div>
                        )}
                        <div className="row wrap">
                          <button
                            className="btn"
                            disabled={busy || toggling === selected.id}
                            onClick={() =>
                              void onToggleA2a(selected, !selected.a2aOpen)
                            }
                          >
                            {selected.a2aOpen
                              ? t('dir.leave')
                              : t('dir.join')}
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="muted insp-empty">
                        {t('insp.selectHint')}
                      </p>
                    )}
                    <div className="inspector-traffic">
                      <div className="insp-kicker">
                        {selected
                          ? t('insp.busForNode')
                          : t('insp.recentBus')}
                      </div>
                      {(selected ? relatedBus : messages.slice(0, 8)).map(
                        (m) => (
                          <div key={m.id} className="insp-msg">
                            <span className="mono muted">
                              {m.from}→{m.to}
                            </span>
                            <span>
                              {typeof m.payload === 'object' &&
                              m.payload &&
                              'text' in (m.payload as object)
                                ? String(
                                    (m.payload as { text: string }).text
                                  ).slice(0, 80)
                                : JSON.stringify(m.payload).slice(0, 80)}
                            </span>
                          </div>
                        )
                      )}
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    className="insp-rail"
                    title={t('insp.expand')}
                    onClick={toggleInspector}
                  >
                    <span className="insp-rail-chev">‹</span>
                    <span className="insp-rail-label">
                      {selected?.name || t('common.detail')}
                    </span>
                  </button>
                )}
              </aside>
            </div>
          </main>
        </div>
      )}
    </div>
  );
}
