import { describe, expect, it } from 'vitest';
import template from '@/templates/github/contribution-graph';
import type { SatoriElement } from '@/templates/types';

function textContent(node: unknown): string[] {
  if (typeof node === 'string') return [node];
  if (Array.isArray(node)) return node.flatMap(textContent);
  if (node && typeof node === 'object' && 'props' in node) {
    return textContent((node as SatoriElement).props.children);
  }
  return [];
}

const render = (params: Record<string, string> = {}) =>
  template.render({ ...template.defaults, ...params }) as SatoriElement;

const text = (params: Record<string, string> = {}) => textContent(render(params));

describe('github-contribution-graph', () => {
  it('shows contributions count and defaults by default', () => {
    const shown = text();

    expect(shown).toContain('2,847');
    expect(shown).toContain('contributions');
    expect(shown).toContain('2026');
    expect(shown).toContain('Open Source Contributor');
    expect(shown).toContain('Building in the open, one commit at a time.');
  });

  it('hides the contributions line when cleared while keeping year badge, title, and graph', () => {
    const root = render({ contributions: '' });
    const shown = textContent(root);
    const rootChildren = root.props.children as SatoriElement[];
    const graphBg = rootChildren[0];

    expect(shown).not.toContain('2,847');
    expect(shown).not.toContain('contributions');
    expect(shown).toContain('2026');
    expect(shown).toContain('Open Source Contributor');
    expect(graphBg.props.children).toHaveLength(20);
  });

  it('treats a spaces-only contributions count as cleared', () => {
    const root = render({ contributions: '   ' });
    const shown = textContent(root);
    const graphBg = (root.props.children as SatoriElement[])[0];

    expect(shown).not.toContain('2,847');
    expect(shown).not.toContain('contributions');
    expect(shown).toContain('2026');
    expect(shown).toContain('Open Source Contributor');
    expect(graphBg.props.children).toHaveLength(20);
  });
});
