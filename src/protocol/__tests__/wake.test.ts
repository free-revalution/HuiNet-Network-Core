import {
  createWakeDoc,
  formatWakeMarkdown,
  parseWakeDoc,
} from '../wake';

describe('WAKE v1', () => {
  it('round-trips markdown', () => {
    const doc = createWakeDoc({
      from: 'cli',
      to: 'cursor',
      messageId: 'msg-1',
      type: 'chat',
      summary: 'handoff auth fix',
      changed: ['src/auth.ts'],
      verified: ['npm test'],
      risk: ['session cookies not rotated'],
      next: ['review PR'],
      body: 'please continue',
      intentId: 'intent-1',
    });
    const md = formatWakeMarkdown(doc);
    expect(md).toContain('schema: 1');
    expect(md).toContain('## Changed');
    const parsed = parseWakeDoc(md);
    expect(parsed).not.toBeNull();
    expect(parsed!.from).toBe('cli');
    expect(parsed!.to).toBe('cursor');
    expect(parsed!.changed).toContain('src/auth.ts');
    expect(parsed!.verified).toContain('npm test');
    expect(parsed!.risk[0]).toMatch(/session/);
    expect(parsed!.next).toContain('review PR');
    expect(parsed!.summary).toContain('handoff');
  });
});
