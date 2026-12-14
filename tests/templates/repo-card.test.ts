import { describe, expect, it } from 'vitest';
import template from '@/templates/github/repo-card';
import type { SatoriElement } from '@/templates/types';

function stats(params: Record<string, string | number>) {
  const children: SatoriElement[] = template.render(params).props.children;
  return children.find(child => child.props.style?.borderTop);
}

describe('github-repo-card', () => {
  const defaults = stats({})!.props.children;
  const [language, stars, forks] = defaults;

  it('uses the sample stats when fields are missing', () => {
    expect(defaults.map((item: SatoriElement) => item.props.children[1].props.children))
      .toEqual(['TypeScript', '2.4k', '342']);
  });

  it('removes each cleared stat with its icon or dot and keeps the others in order', () => {
    expect(stats({ stars: '' })?.props.children).toEqual([language, forks]);
    expect(stats({ forks: '' })?.props.children).toEqual([language, stars]);
    expect(stats({ language: '' })?.props.children).toEqual([stars, forks]);
  });

  it('keeps explicit zero counts', () => {
    expect(stats({ stars: 0, forks: '0', language: '' })?.props.children
      .map((item: SatoriElement) => item.props.children[1].props.children)).toEqual(['0', '0']);
  });

  it('omits the bordered row when all stats are blank', () => {
    expect(stats({ stars: '', forks: '', language: '   ' })).toBeUndefined();
  });
});
