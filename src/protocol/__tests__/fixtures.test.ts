import * as fs from 'fs';
import * as path from 'path';
import {
  createWakeDoc,
  formatWakeMarkdown,
  parseWakeDoc,
  type WakeDoc,
} from '../wake';
import { taskFromDeliver, type A2aTask } from '../a2a-shapes';

const FIXTURES = path.join(
  __dirname,
  '../../../docs/examples/fixtures'
);

describe('protocol fixtures (P4)', () => {
  it('wake-v1.example.json matches WakeDoc + round-trip', () => {
    const raw = JSON.parse(
      fs.readFileSync(path.join(FIXTURES, 'wake-v1.example.json'), 'utf-8')
    ) as WakeDoc;
    expect(raw.schema).toBe('1');
    expect(raw.changed.length).toBeGreaterThan(0);
    const md = formatWakeMarkdown(raw);
    const parsed = parseWakeDoc(md);
    expect(parsed?.from).toBe(raw.from);
    expect(parsed?.changed).toEqual(expect.arrayContaining(raw.changed));
  });

  it('a2a-task.example.json has required A2A task fields', () => {
    const task = JSON.parse(
      fs.readFileSync(path.join(FIXTURES, 'a2a-task.example.json'), 'utf-8')
    ) as A2aTask;
    expect(task.id).toBeTruthy();
    expect(task.status.state).toBe('submitted');
    expect(task.history?.[0]?.parts[0]).toMatchObject({ kind: 'text' });

    const generated = taskFromDeliver({
      id: task.id,
      text: 'Handoff: auth middleware is ready for review.',
      from: 'claude-code',
      to: 'cursor',
      contextId: task.contextId,
    });
    expect(generated.metadata?.protocol).toBe('huinet-local-a2a');
  });

  it('a2a-agent-card.slim.json carries x-huinet agentId', () => {
    const card = JSON.parse(
      fs.readFileSync(
        path.join(FIXTURES, 'a2a-agent-card.slim.json'),
        'utf-8'
      )
    ) as { name: string; 'x-huinet'?: { agentId: string } };
    expect(card.name).toBeTruthy();
    expect(card['x-huinet']?.agentId).toBe('demo-coder');
  });

  it('createWakeDoc factory stays fixture-compatible', () => {
    const doc = createWakeDoc({
      from: 'a',
      to: 'b',
      messageId: 'm',
      type: 'chat',
      summary: 's',
      changed: ['f'],
    });
    expect(doc.schema).toBe('1');
  });
});
