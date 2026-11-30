# Adapter template — add a local network peer

Preferred contributions are **network adapters**, not orchestration engines.

## Checklist

1. **Detector** — return a `DiscoveredAgent` when the product is installed/running  
2. **Capabilities** — tag what it can do (`mcp`, `cli`, `ide`, `sessions`, …)  
3. **Sessions (optional)** — map conversations to `kind: 'session'` nodes  
4. **Card skills (optional)** — add a hint block in `src/hub/agent-card.ts` `SKILL_HINTS`  
5. **Tests** — detector smoke + card shape via `assertAgentCardShape`  
6. **Docs** — one paragraph in this folder + link from README

## Minimal detector sketch

```ts
// Place under src/inventory/ (or register via scanner.registerDetector)
import type { AgentDetector, DiscoveredAgent } from '../types';

export const myAgentDetector: AgentDetector = {
  id: 'my-agent',
  name: 'My Agent',
  async detect(): Promise<DiscoveredAgent | null> {
    // return null if not installed
    return {
      id: 'my-agent',
      name: 'My Agent',
      presence: 'installed',
      capabilities: ['mcp', 'cli'],
      signals: ['config:~/.my-agent'],
      scannedAt: Date.now(),
      kind: 'runtime',
    };
  },
};
```

Register in the scanner’s built-in detector list (see `src/inventory/detectors.ts`).

## Intent / Plane bridge (optional)

- Import intents: `POST /api/intent/import` with `{ "jsonl": "..." }` or `{ "intents": [...] }`  
- Example file: [`../examples/intents.example.jsonl`](../examples/intents.example.jsonl)

## Non-goals for adapters

Do not add team lead logic, role graphs, or model routing inside the adapter.
