import { describe, expect, it } from 'vitest';
import template from '@/templates/github/stars-banner';
import type { SatoriElement } from '@/templates/types';

function textContent(node: unknown): string[] {
  if (typeof node === 'string') return [node];
  if (Array.isArray(node)) return node.flatMap(textContent);
  if (node && typeof node === 'object' && 'props' in node) {
    return textContent((node as SatoriElement).props.children);
  }
  return [];
}

const text = (params: Record<string, string>) => textContent(template.render({ ...template.defaults, ...params }));

describe('github-stars-banner', () => {
  it('shows the growth pill by default', () => {
    expect(text({})).toContain('+2.4k this month');
  });

  it('leaves out a cleared growth', () => {
    const shown = text({ starCount: '312', growth: '' });

    expect(shown).toContain('312');
    expect(shown).not.toContain('+2.4k this month');
    expect(shown).not.toContain('↑');
  });

  it('leaves out a growth of only spaces', () => {
    expect(text({ growth: '   ' })).not.toContain('↑');
  });
});
