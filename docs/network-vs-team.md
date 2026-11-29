# Agent Network vs Agent Team

HuiNet is a **local Agent Network** substrate — not an Agent Team / multi-agent orchestration product.

## One-line distinction

| | **Network** (HuiNet) | **Team** (CrewAI, Claude Agent Teams, LangGraph crews…) |
|---|---|---|
| Lifespan | Persistent fabric on the machine | Ephemeral group for one job |
| Question | Who is reachable? What can they do? How do intents circulate? | Who plays which role? Who leads? What’s on the board? |
| Metaphor | Switch / local ISP | Org chart / project squad |
| Success | Discover → address → deliver → shared plane | Assign → collaborate → finish task |

Teams may form **on top of** a network (task overlay). The network must exist first and stay after the team dissolves.

## Research basis

1. **Zhang & Liu, *Agent Network for Open Multi-Agent Collaboration with Shared Cognition*** (Tsinghua Science and Technology, 2026)  
   Agent network = dual narrow waist: connectivity locator + circulating task semantics + shared cognition. LLM multi-agent frameworks are **application layers above** that waist — not replacements for it. MCP/A2A stabilize interfaces; they do not by themselves provide network-level discovery + independent intent objects + protocol-visible shared cognition.

2. **Internet of Agents survey** (arXiv:2505.07176)  
   Distinguishes a long-lived agent fabric from **task-oriented ephemeral overlays** (micro-swarms) that assemble for a mission and dissolve.

3. **PANDA** (arXiv:2609.38482)  
   Separates **team assembly** from the network: once members are chosen, an overlay communication graph is created for that team. Network ≠ team.

4. **AaaS-AN** (arXiv:2505.08446)  
   Positions an Agent Network as the organizing layer for agent services; MCP alone does not organize agent-level collaboration.

5. **Industry**  
   - [MCP](https://modelcontextprotocol.io/) — agent ↔ tools  
   - [A2A](https://a2a-protocol.org/) — agent ↔ agent task envelopes  
   - [ANP](https://github.com/agent-network-protocol/AgentNetworkProtocol) — open discovery / agent descriptions  
   HuiNet implements a **localhost** fabric compatible in spirit (Agent Cards, discovery directory, mailbox delivery), without claiming to replace those standards.

## What HuiNet owns

- **Discovery** — inventory + capability cards on `127.0.0.1`  
- **Addressing / delivery** — WS when live, durable mailbox for MCP clients  
- **Intent objects** — goals, constraints, success criteria, required capabilities  
- **Shared plane** — claims / evidence / decisions agents can cite together  

## What HuiNet explicitly does not own

- Role graphs, lead/teammate runtimes, crew workflows → use CrewAI / Claude Agent Teams / LangGraph  
- Model / API key routing → use Magpie / CC Switch  
- Cloud multi-tenant SaaS mesh  

## Contributor fit

Prefer PRs that add **network adapters** (detectors, Agent Cards, IntentDoc bridges, plane exporters) over new orchestration algorithms.
