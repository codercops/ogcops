import { describe, expect, it } from 'vitest';
import template from '@/templates/saas/testimonial-banner';
import type { SatoriElement } from '@/templates/types';

function textContent(node: unknown): string[] {
  if (typeof node === 'string') return [node];
  if (Array.isArray(node)) return node.flatMap(textContent);
  if (node && typeof node === 'object' && 'props' in node) {
    return textContent((node as SatoriElement).props.children);
  }
  return [];
}

function hasStyleProp(node: unknown, prop: string): boolean {
  if (Array.isArray(node)) return node.some((item) => hasStyleProp(item, prop));
  if (node && typeof node === 'object' && 'props' in node) {
    const el = node as SatoriElement;
    if (el.props.style && prop in el.props.style) return true;
    return hasStyleProp(el.props.children, prop);
  }
  return false;
}

const render = (params: Record<string, string>) =>
  template.render({ ...template.defaults, ...params });

describe('saas-testimonial-banner', () => {
  it('shows avatar initial, name, and role when nothing is cleared', () => {
    const tree = render({});
    const shown = textContent(tree);

    expect(shown).toContain('S');
    expect(shown).toContain('Sarah Chen');
    expect(shown).toContain('CTO at TechCorp');
    expect(hasStyleProp(tree, 'borderTop')).toBe(true);
  });

  it('leaves the name on its own when role is cleared', () => {
    const tree = render({ customerName: 'Priya N.', customerRole: '' });
    const shown = textContent(tree);

    expect(shown).toContain('P');
    expect(shown).toContain('Priya N.');
    expect(shown).not.toContain('CTO at TechCorp');
  });

  it('drops name and avatar when name is cleared while keeping a set role', () => {
    const tree = render({ customerName: '', customerRole: 'Staff Engineer' });
    const shown = textContent(tree);

    expect(shown).toContain('Staff Engineer');
    expect(shown).not.toContain('Sarah Chen');
    expect(shown).not.toContain('S');
  });

  it('keeps site name right-aligned when both name and role are cleared', () => {
    const tree = render({ customerName: '', customerRole: '', siteName: 'acme.dev' });
    const shown = textContent(tree);

    expect(shown).toContain('acme.dev');
    expect(shown).not.toContain('Sarah Chen');
    expect(shown).not.toContain('CTO at TechCorp');
    const bottomRow = tree.props.children[tree.props.children.length - 1] as SatoriElement;
    expect(bottomRow.props.style?.justifyContent).toBe('flex-end');
  });

  it('drops the bottom row and its border when name, role, and site name are all cleared', () => {
    const tree = render({ customerName: '', customerRole: '', siteName: '' });
    const shown = textContent(tree);

    expect(shown.some((s) => s.includes(template.defaults.quote as string))).toBe(true);
    expect(hasStyleProp(tree, 'borderTop')).toBe(false);
  });
});
