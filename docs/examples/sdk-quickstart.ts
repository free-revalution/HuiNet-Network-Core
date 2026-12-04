/**
 * Embed HuiNet in another project (after npm link / install @huinet/network).
 *
 *   import { createHuiNetClient } from '@huinet/network/sdk';
 */
import { createHuiNetClient } from '../sdk';

async function main() {
  const client = createHuiNetClient();
  await client.health();

  await client.register({
    agentId: 'my-bot',
    harness: 'custom',
    projectPath: process.cwd(),
    skills: ['code'],
  });

  const lease = await client.acquireLease({
    agentId: 'my-bot',
    projectPath: process.cwd(),
    reason: 'sdk-quickstart',
  });
  console.log('lease', lease);

  const delivered = await client.deliver({
    to: 'demo-coder',
    text: 'hello from SDK',
    from: 'my-bot',
    changed: ['docs/examples/sdk-quickstart.ts'],
    next: ['ack via inbox'],
    allowBusy: true,
  });
  console.log('deliver', delivered);

  if ('ok' in lease && lease.ok) {
    await client.releaseLease({ agentId: 'my-bot', projectPath: process.cwd() });
  }

  console.log(await client.ledger({ limit: 10 }));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
