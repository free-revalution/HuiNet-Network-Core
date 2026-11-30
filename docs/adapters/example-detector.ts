/**
 * Example detector for contributors — not registered by default.
 * Copy into src/inventory/detectors.ts (or register via AgentScanner).
 */

import type { AgentDetector, DiscoveredAgent } from '../../src/inventory/types';

/**
 * Toy detector that always reports a manual “example” peer when
 * HUINET_EXAMPLE_ADAPTER=1 is set in the environment.
 */
export const exampleAdapterDetector: AgentDetector = {
  id: 'example-adapter',
  name: 'Example Adapter',
  detect(): DiscoveredAgent | null {
    if (process.env.HUINET_EXAMPLE_ADAPTER !== '1') return null;
    return {
      id: 'example-adapter',
      name: 'Example Adapter',
      presence: 'installed',
      capabilities: ['mcp', 'cli'],
      signals: ['env:HUINET_EXAMPLE_ADAPTER'],
      scannedAt: Date.now(),
      kind: 'runtime',
    };
  },
};
