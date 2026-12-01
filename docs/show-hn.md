# Show HN draft

## Title

**Show HN: HuiNet – local agent fabric with readable topology & traffic↔token ledger**

## First comment

Hi HN —

Same-machine agents already share a laptop. HuiNet gives them a **readable A2A fabric**:

1. **Topology map** — who is on-net; edges = real traffic  
2. **Traffic ledger** — unicast / fanout / broadcast ↔ hops ↔ induced tokens  
3. **Last-mile** — `~/.huinet/lastmile/<id>/WAKE.md` + inbox  
4. Intent / Cards circulate on that fabric  
5. Optional observer UI (topology-first)

Localhost only (`127.0.0.1`). Inspired by A2A / ANP / IoA.

```bash
npm install && npm run build && npm run build:ui && npm link
huinet start && huinet demo && huinet traffic report
open http://127.0.0.1:19527
```

Happy to dig into topology cost or last-mile into harnesses.
