import { describe, expect, it } from 'vitest';
import template from '@/templates/newsletter/subscriber-count';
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

describe('newsletter-subscriber-count', () => {
  it('shows the subscriber count and defaults by default', () => {
    expect(text()).toEqual([
      'CodeWeekly',
      '50,000+',
      'developers get our weekly newsletter',
      'Join the Community',
    ]);
  });

  it('hides the subscriber count block when cleared', () => {
    const shown = text({ subscriberCount: '' });

    expect(shown).not.toContain('50,000+');
    expect(shown).toEqual([
      'CodeWeekly',
      'developers get our weekly newsletter',
      'Join the Community',
    ]);
  });

  it('treats a spaces-only subscriber count as cleared', () => {
    const shown = text({ subscriberCount: '   ' });

    expect(shown).not.toContain('50,000+');
    expect(shown).toEqual([
      'CodeWeekly',
      'developers get our weekly newsletter',
      'Join the Community',
    ]);
  });
});
