# The Agent Network layer

HuiNet implements a **local Agent Network** substrate: a persistent fabric on one machine where peers can be discovered, addressed, and measured.

## What this layer owns

| Concern | HuiNet |
|:--------|:-------|
| Lifespan | Persistent fabric while the hub runs |
| Core questions | Who is reachable? What can they do? What does traffic cost? |
| Success | Discover → address → deliver → shared plane + traffic ledger |

Task-oriented groups (roles, lead/teammate loops, crew workflows) can form **on top of** this fabric for a mission and dissolve afterward. The network stays.

## Research pointers

1. **Zhang & Liu, *Agent Network for Open Multi-Agent Collaboration with Shared Cognition*** (Tsinghua Science and Technology, 2026) — connectivity + circulating task semantics + shared cognition as a narrow waist; LLM multi-agent frameworks sit above that waist.

2. **Internet of Agents** (arXiv:2505.07176) — long-lived agent fabric vs task-oriented ephemeral overlays.

3. **PANDA** (arXiv:2609.38482) — separates member selection from the communication graph built for a mission.

4. **Industry interfaces** — [MCP](https://modelcontextprotocol.io/), [A2A](https://a2a-protocol.org/), [ANP](https://github.com/agent-network-protocol/AgentNetworkProtocol). HuiNet stays localhost-scoped while speaking in that spirit (cards, discovery, mailbox delivery).

## Contributor fit

Prefer PRs that strengthen **network** capabilities: detectors, Agent Cards, IntentDoc bridges, plane exporters, topology / traffic clarity.
