# Embed HuiNet in another project

HuiNet is meant to be called like a local daemon — from app code, scripts, or CI.

## SDK

```bash
npm install @huinet/network   # or: npm link from a clone
```

```ts
import { createHuiNetClient } from '@huinet/network/sdk';

const hub = createHuiNetClient(); // http://127.0.0.1:19527
await hub.health();
await hub.register({ agentId: 'ci-bot', projectPath: process.cwd() });
await hub.deliver({
  to: 'demo-coder',
  text: 'build green',
  changed: ['dist/'],
  allowBusy: true,
});
console.log(await hub.ledger({ limit: 5 }));
```

See [examples/sdk-quickstart.ts](./examples/sdk-quickstart.ts).

## Protocol fixtures

Machine-readable contracts under [`examples/fixtures/`](./examples/fixtures/):

- `wake-v1.example.json` — structured last-mile handoff  
- `a2a-task.example.json` — A2A-shaped task dual-write  
- `a2a-agent-card.slim.json` — slim card + `x-huinet` extensions  

## CI sidecar

From a HuiNet checkout (or as a git submodule / npm postinstall build):

```bash
bash scripts/sidecar.sh
```

GitHub Actions: [`.github/workflows/sidecar.yml`](../.github/workflows/sidecar.yml).

## Optional egress (off-box)

```bash
huinet egress --url https://other-host:19527 --to agent-b --text 'ping'
# or SDK: client.egress({ baseUrl, to, text })
```

Local hot path stays on localhost; egress is explicit and logged to the activity ledger.
