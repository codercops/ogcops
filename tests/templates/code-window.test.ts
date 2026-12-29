import { describe, it, expect } from 'vitest';
import codeWindow from '@/templates/github/code-window';
import type { SatoriElement } from '@/templates/types';

/** Every string rendered anywhere in the element tree, in order. */
function texts(node: unknown): string[] {
  if (typeof node === 'string') return [node];
  if (Array.isArray(node)) return node.flatMap(texts);
  if (node && typeof node === 'object' && 'props' in node) {
    return texts((node as SatoriElement).props.children);
  }
  return [];
}

const render = (overrides: Record<string, unknown> = {}) =>
  texts(codeWindow.render({ ...codeWindow.defaults, ...overrides }));

describe('github-code-window template', () => {
  it('shows index.ts in the tab by default', () => {
    expect(render()).toContain('index.ts');
  });

  it('does not put index.ts back when File Name is cleared', () => {
    expect(render({ fileName: '' })).not.toContain('index.ts');
  });

  it('treats a spaces-only File Name as blank', () => {
    expect(render({ fileName: '   ' })).not.toContain('index.ts');
  });

  it('truncates a long file name to 90 characters', () => {
    const output = render({ fileName: 'a'.repeat(200) });
    const longest = Math.max(...output.map((t) => Array.from(t).length));
    expect(longest).toBeLessThanOrEqual(90);
  });

  it('truncates a long project name to 80 characters', () => {
    const output = render({ title: 'b'.repeat(200) });
    expect(output.some((t) => Array.from(t).length === 80)).toBe(true);
    expect(output).not.toContain('b'.repeat(200));
  });
});
