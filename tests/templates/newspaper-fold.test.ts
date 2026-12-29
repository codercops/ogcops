import { describe, expect, it } from 'vitest';
import template from '@/templates/newsletter/newspaper-fold';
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

describe('newsletter-newspaper-fold', () => {
  it('shows the masthead name and date by default', () => {
    expect(text({})).toEqual(expect.arrayContaining(['THE DAILY DEV', 'Wednesday, January 15, 2026']));
  });

  it.each(['', '   '])('hides the masthead name when site name is cleared to %j, keeping the date', (siteName) => {
    const shown = text({ siteName });
    expect(shown[0]).toBe('Wednesday, January 15, 2026');
    expect(shown).not.toContain('THE DAILY DEV');
    expect(shown).toContain('Wednesday, January 15, 2026');
  });
});
