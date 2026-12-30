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

  it('shows the star count, label, and growth pill by default', () => {
    const shown = text({});

    expect(shown).toContain('12,847');
    expect(shown).toContain('GitHub Stars');
    expect(shown).toContain('+2.4k this month');
  });

  it('hides the star count and GitHub Stars label when cleared while keeping star icon and growth pill', () => {
    const root = template.render({ ...template.defaults, starCount: '' }) as SatoriElement;
    const shown = textContent(root);
    const rightCol = (root.props.children as SatoriElement[])[2];
    const rightChildren = rightCol.props.children as SatoriElement[];

    expect(shown).not.toContain('12,847');
    expect(shown).not.toContain('GitHub Stars');
    expect(shown).toContain('+2.4k this month');
    expect(rightChildren[0].props.children).toHaveProperty('type', 'svg');
  });

  it('treats a spaces-only star count as cleared', () => {
    const shown = text({ starCount: '   ' });

    expect(shown).not.toContain('12,847');
    expect(shown).not.toContain('GitHub Stars');
    expect(shown).toContain('+2.4k this month');
  });
});
