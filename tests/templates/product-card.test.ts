import { describe, expect, it } from 'vitest';
import productCard from '@/templates/ecommerce/product-card';
import type { SatoriElement } from '@/templates/types';

function textContent(node: unknown): string[] {
  if (typeof node === 'string') return [node];
  if (Array.isArray(node)) return node.flatMap(textContent);
  if (node && typeof node === 'object' && 'props' in node) {
    return textContent((node as SatoriElement).props.children);
  }
  return [];
}

const render = (overrides: Record<string, unknown> = {}) =>
  productCard.render({ ...productCard.defaults, ...overrides });

describe('ecommerce-product-card', () => {
  it('omits only a cleared price and keeps the original card content', () => {
    const defaults = textContent(render());
    const clearedPrice = textContent(render({ price: '' }));

    expect(defaults).toContain('$99.99');
    expect(clearedPrice).toEqual(defaults.filter((text) => text !== '$99.99'));
  });

  it('treats a whitespace-only price as blank', () => {
    const clearedPrice = textContent(render({ price: '   ' }));

    expect(clearedPrice).not.toContain('$99.99');
    expect(clearedPrice).toContain('Wireless Noise-Cancelling Headphones');
    expect(clearedPrice).toContain('TechStore');
    expect(clearedPrice).toContain('128 reviews');
  });
});
