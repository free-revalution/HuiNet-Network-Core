export type Locale = 'zh' | 'en';

const STORAGE_KEY = 'huinet.locale';

const zh = {
  'title.offline': 'Hub 离线',
  'title.fabric': '网络 {open}/{total}',
  'lang.zh': '中文',
  'lang.en': 'EN',
  'lang.toggle': '切换语言',

  'nav.views': '网络面',
  'nav.network': '网络',
  'nav.network.hint': '拓扑 · 代价',
  'nav.peers': '节点',
  'nav.peers.hint': '拓扑图 · 入网',
  'nav.intent': '意图',
  'nav.intent.hint': '发布 · 解析 · 投递',
  'nav.plane': '平面',
  'nav.plane.hint': '主张 · 证据 · 决策',
  'nav.traffic': '流量',
  'nav.traffic.hint': '怎么发 · 花多少',
  'nav.system': '系统',
  'nav.system.hint': 'Hub · MCP',

  'dash.hint':
    '先看清拓扑与流量代价，再谈协议。本页只观测；写入走 CLI / MCP。',
  'dash.operator': '操作',
  'dash.operatorHint': '次要：开启后才显示写入表单；默认只读观测',
  'dash.readOnly': '只读观测 — 右上角「操作」或 CLI / MCP 写入',
  'dash.kpi.peers': '入网 / 库存',
  'dash.kpi.hops': '总送达',
  'dash.kpi.intents': 'Intent',
  'dash.kpi.plane': 'Plane',
  'dash.kpi.tokens': '总 token',
  'dash.openPeers': '已入网节点',
  'dash.noPeers': '尚无入网节点 — CLI: huinet agents connect-all',
  'dash.recentTraffic': '最近流量',
  'dash.recentIntents': '最近 Intent',
  'dash.recentPlane': '最近 Plane',
  'dash.topoCost': '三种发法的代价',
  'dash.topoFootnote': '条越宽，同一内容花的 token 越多',
  'dash.seeTraffic': '看流量',
  'dash.cli': '看清拓扑的最快路径',
  'dash.cliHint': 'demo 产生一对多流量 → 在流量页看代价',

  'topo.unicast': '点对点',
  'topo.fanout': '一对多',
  'topo.broadcast': '全网广播',

  'waist.discover': '发现',
  'waist.intent': '意图',
  'waist.deliver': '投递',
  'waist.lastmile': '最后一公里',
  'waist.traffic': '流量账本',

  'traffic.networkHint':
    '同内容发给越多节点，送达次数和 token 代价越高',
  'traffic.kpi.events': '投递次数',
  'traffic.kpi.hops': '总送达',
  'traffic.kpi.tokens': '总 token',
  'traffic.kpi.bytes': '字节',
  'traffic.byTopology': '三种发法',
  'traffic.relHint':
    '点对点是基准；一对多 / 全网广播会把同一句话送到更多节点，所以更贵',
  'traffic.card.tokens': '花费 token',
  'traffic.card.deliveries': '送达次数',
  'traffic.card.baseline': '基准（最便宜）',
  'traffic.card.costlier': '约贵 ×{n}',
  'traffic.card.noCompare': '暂无比对',
  'traffic.story.meta': '{tokens} token · 送达 {hops} 次',
  'traffic.recent': '最近发生了什么',
  'traffic.sendPlaceholder': '向网络发送…',
  'traffic.empty': '暂无流量',
  'traffic.emptyHint':
    '还没有流量 — 运行 huinet demo，或开启「操作」发一条一对多消息',

  'dir.hint': '默认拓扑图：边=真实流量。目录列出可发现节点；Join 后可投递',
  'dir.topology': '拓扑',
  'dir.directory': '目录',
  'dir.join': '入网',
  'dir.leave': '离网',
  'dir.empty': '暂无节点 — 先扫描',
  'dir.scopeActive': '活跃',
  'dir.scopeAll': '全部 {n}',

  'intent.hint':
    '拓扑清楚后再投递：发布目标 → resolve 能力 → deliver 到候选节点',
  'intent.goal': '目标…',
  'intent.caps': '能力标签（逗号分隔）',
  'intent.publish': '发布',
  'intent.resolve': '解析',
  'intent.deliver': '投递',
  'intent.empty': '尚无 Intent',

  'plane.hint': 'Shared Plane：跨节点共享主张 / 证据 / 决策（非团队聊天）',
  'plane.title': '写入平面…',
  'plane.post': '发布',
  'plane.empty': '平面为空',

  'fabric.hint':
    '拓扑可读 · 边=真实流量 · {open}/{total} 入网 · {links} 链路 · {tokens} tok',
  'fabric.empty': '扫描本机显示节点；有流量后出现边 — 先看拓扑再谈协议',

  'sb.scanAgents': '扫描节点',
  'sb.joinAll': '全部入网',
  'sb.leaveAll': '全部离网',
  'sb.system': '系统',
  'sb.peers': '节点',
  'sb.filter': '筛选…',
  'sb.onNetwork': '已入网',
  'sb.discovered': '已发现',
  'sb.emptyPeers': '无节点',
  'sb.doctor': '自检',
  'sb.doctorTitle': '运行 doctor',
  'sb.clickCheck': '点击检查',
  'sb.a2a': '入网',
  'sb.intents': 'Intent',
  'sb.tokens': 'Token',
  'sb.scan': '扫描',

  'presence.connected': '已连接',
  'presence.running': '运行中',
  'presence.installed': '已安装',
  'presence.liveWs': 'WS 在线',
  'presence.onFabric': '已入网',

  'insp.collapse': '收起',
  'insp.expand': '展开',
  'insp.session': '会话',
  'insp.agent': '节点',
  'insp.mcp': 'MCP',
  'insp.mcpWired': '已接入',
  'insp.mcpReady': '可接入',
  'insp.mcpNone': '不支持',
  'insp.token': 'Token',
  'insp.lastmile': '最后一公里',
  'insp.selectHint': '选择一个节点',
  'insp.busForNode': '该节点总线',
  'insp.recentBus': '最近总线',

  'sys.hub': 'Local Hub',
  'sys.doctor': 'Doctor',
  'sys.runCheck': '尚未检查',
  'sys.mcp': 'MCP 接入（适配器，不是网络）',
  'sys.mcpHint': '把 Agent 接到 Hub；网络能力仍是 discover / deliver / traffic',

  'common.close': '关闭',
  'common.send': '发送',
  'common.check': '检查',
  'common.detail': '详情',
  'common.broadcast': '广播 / 全部入网',

  'offline.title': 'Hub 未运行',
  'offline.body': '在终端执行 huinet start，然后点重连。',
  'offline.reconnect': '重连',

  'toast.scanned': '扫描到 {n} 个节点',
  'toast.joined': '已入网 {n}',
  'toast.left': '已离网 {n}',
  'toast.peerJoined': '节点已入网',
  'toast.peerLeft': '节点已离网',
  'toast.delivered': '已投递',
  'toast.intentPublished': 'Intent 已发布',
  'toast.intentDelivered': '已投递到 {n} 个节点',
  'toast.planePosted': '已写入 Plane',
} as const;

type DictKey = keyof typeof zh;

const en: Record<DictKey, string> = {
  'title.offline': 'Hub offline',
  'title.fabric': 'Network {open}/{total}',
  'lang.zh': '中文',
  'lang.en': 'EN',
  'lang.toggle': 'Language',

  'nav.views': 'Network',
  'nav.network': 'Network',
  'nav.network.hint': 'Topology · cost',
  'nav.peers': 'Peers',
  'nav.peers.hint': 'Topology map · join',
  'nav.intent': 'Intent',
  'nav.intent.hint': 'Publish · resolve · deliver',
  'nav.plane': 'Plane',
  'nav.plane.hint': 'Claims · evidence · decisions',
  'nav.traffic': 'Traffic',
  'nav.traffic.hint': 'How you send · what it costs',
  'nav.system': 'System',
  'nav.system.hint': 'Hub · MCP',

  'dash.hint':
    'See topology and traffic cost before debating protocol. Observe-only; write via CLI / MCP.',
  'dash.operator': 'Operate',
  'dash.operatorHint': 'Secondary: show write forms; default is read-only observe',
  'dash.readOnly': 'Read-only observe — toggle Operate or use CLI / MCP',
  'dash.kpi.peers': 'On net / inventory',
  'dash.kpi.hops': 'Deliveries',
  'dash.kpi.intents': 'Intent',
  'dash.kpi.plane': 'Plane',
  'dash.kpi.tokens': 'Total tokens',
  'dash.openPeers': 'Peers on the network',
  'dash.noPeers': 'No peers joined — CLI: huinet agents connect-all',
  'dash.recentTraffic': 'Recent traffic',
  'dash.recentIntents': 'Recent intents',
  'dash.recentPlane': 'Recent plane',
  'dash.topoCost': 'Cost of three ways to send',
  'dash.topoFootnote': 'Wider bar = more tokens for the same content',
  'dash.seeTraffic': 'Traffic',
  'dash.cli': 'Fastest path to a readable topology',
  'dash.cliHint': 'demo creates one-to-many traffic → see cost on Traffic',

  'topo.unicast': 'One to one',
  'topo.fanout': 'One to many',
  'topo.broadcast': 'To everyone',

  'waist.discover': 'Discover',
  'waist.intent': 'Intent',
  'waist.deliver': 'Deliver',
  'waist.lastmile': 'Last-mile',
  'waist.traffic': 'Traffic ledger',

  'traffic.networkHint':
    'Same message to more peers costs more deliveries and tokens',
  'traffic.kpi.events': 'Sends',
  'traffic.kpi.hops': 'Deliveries',
  'traffic.kpi.tokens': 'Total tokens',
  'traffic.kpi.bytes': 'Bytes',
  'traffic.byTopology': 'Three ways to send',
  'traffic.relHint':
    'One-to-one is the baseline; one-to-many / broadcast deliver the same words to more peers, so they cost more',
  'traffic.card.tokens': 'Tokens spent',
  'traffic.card.deliveries': 'Deliveries',
  'traffic.card.baseline': 'Baseline (cheapest)',
  'traffic.card.costlier': 'About ×{n} costlier',
  'traffic.card.noCompare': 'No comparison yet',
  'traffic.story.meta': '{tokens} tokens · {hops} deliveries',
  'traffic.recent': 'What just happened',
  'traffic.sendPlaceholder': 'Send on the network…',
  'traffic.empty': 'No traffic yet',
  'traffic.emptyHint':
    'No traffic yet — run huinet demo, or turn on Operate and send one-to-many',

  'dir.hint':
    'Topology map by default: edges = real traffic. Directory lists discoverable peers; Join to deliver',
  'dir.topology': 'Topology',
  'dir.directory': 'Directory',
  'dir.join': 'Join',
  'dir.leave': 'Leave',
  'dir.empty': 'No peers — scan first',
  'dir.scopeActive': 'Active',
  'dir.scopeAll': 'All {n}',

  'intent.hint':
    'Deliver after topology is clear: publish → resolve → deliver to candidates',
  'intent.goal': 'Goal…',
  'intent.caps': 'Capability tags (comma-separated)',
  'intent.publish': 'Publish',
  'intent.resolve': 'Resolve',
  'intent.deliver': 'Deliver',
  'intent.empty': 'No intents yet',

  'plane.hint':
    'Shared Plane: cross-peer claims / evidence / decisions (not team chat)',
  'plane.title': 'Post to plane…',
  'plane.post': 'Post',
  'plane.empty': 'Plane is empty',

  'fabric.hint':
    'readable topology · edges = real traffic · {open}/{total} on net · {links} links · {tokens} tok',
  'fabric.empty':
    'Scan to show nodes; edges appear after traffic — see topology before protocol',

  'sb.scanAgents': 'Scan peers',
  'sb.joinAll': 'Join all',
  'sb.leaveAll': 'Leave all',
  'sb.system': 'System',
  'sb.peers': 'Peers',
  'sb.filter': 'Filter…',
  'sb.onNetwork': 'On network',
  'sb.discovered': 'Discovered',
  'sb.emptyPeers': 'No peers',
  'sb.doctor': 'Doctor',
  'sb.doctorTitle': 'Run doctor',
  'sb.clickCheck': 'Click to check',
  'sb.a2a': 'On net',
  'sb.intents': 'Intent',
  'sb.tokens': 'Token',
  'sb.scan': 'Scan',

  'presence.connected': 'Connected',
  'presence.running': 'Running',
  'presence.installed': 'Installed',
  'presence.liveWs': 'Live WS',
  'presence.onFabric': 'On network',

  'insp.collapse': 'Collapse',
  'insp.expand': 'Expand',
  'insp.session': 'Session',
  'insp.agent': 'Peer',
  'insp.mcp': 'MCP',
  'insp.mcpWired': 'Wired',
  'insp.mcpReady': 'Ready',
  'insp.mcpNone': 'N/A',
  'insp.token': 'Token',
  'insp.lastmile': 'Last-mile',
  'insp.selectHint': 'Select a peer',
  'insp.busForNode': 'Bus for peer',
  'insp.recentBus': 'Recent bus',

  'sys.hub': 'Local Hub',
  'sys.doctor': 'Doctor',
  'sys.runCheck': 'Not checked yet',
  'sys.mcp': 'MCP access (adapter, not the network)',
  'sys.mcpHint':
    'Attach an agent to the Hub; the network is still discover / deliver / traffic',

  'common.close': 'Close',
  'common.send': 'Send',
  'common.check': 'Check',
  'common.detail': 'Detail',
  'common.broadcast': 'Broadcast / all joined',

  'offline.title': 'Hub is not running',
  'offline.body': 'Run huinet start in a terminal, then reconnect.',
  'offline.reconnect': 'Reconnect',

  'toast.scanned': 'Scanned {n} peers',
  'toast.joined': 'Joined {n}',
  'toast.left': 'Left {n}',
  'toast.peerJoined': 'Peer joined',
  'toast.peerLeft': 'Peer left',
  'toast.delivered': 'Delivered',
  'toast.intentPublished': 'Intent published',
  'toast.intentDelivered': 'Delivered to {n} peers',
  'toast.planePosted': 'Posted to plane',
};

const dicts: Record<Locale, Record<DictKey, string>> = { zh, en };

export type TFunction = (
  key: DictKey,
  vars?: Record<string, string | number>
) => string;

export function loadLocale(): Locale {
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q === 'en' || q === 'zh') {
      localStorage.setItem(STORAGE_KEY, q);
      return q;
    }
  } catch {
    // ignore
  }
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === 'en' || v === 'zh') return v;
  } catch {
    // ignore
  }
  return navigator.language?.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

export function saveLocale(locale: Locale): void {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // ignore
  }
}

export function createT(locale: Locale): TFunction {
  const dict = dicts[locale] || dicts.en;
  return (key, vars) => {
    let s = dict[key] ?? dicts.en[key] ?? String(key);
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        s = s.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
      }
    }
    return s;
  };
}

export type { DictKey };
