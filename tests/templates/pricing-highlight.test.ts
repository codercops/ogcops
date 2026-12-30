import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import satori, { type SatoriNode } from 'satori';
import pricingHighlight from '@/templates/saas/pricing-highlight';
import type { SatoriElement } from '@/templates/types';

const fonts = ['Inter-Regular', 'Inter-SemiBold', 'Inter-Bold'].map((file) => ({
  name: 'Inter',
  data: readFileSync(`public/fonts/${file}.woff`),
  weight: (file.endsWith('SemiBold') ? 600 : file.endsWith('Bold') ? 700 : 400) as 400 | 600 | 700,
  style: 'normal' as const,
}));

async function layout(price: string) {
  const nodes: SatoriNode[] = [];
  await satori(pricingHighlight.render({ ...pricingHighlight.defaults, price }) as any, {
    width: 1200, height: 630, fonts, onNodeDetected: (node) => nodes.push(node),
  });
  const priceNode = nodes.find((node) => node.props.style?.flexShrink === 0)!;
  const period = nodes.find((node) => node.textContent === '/month')!;
  const card = nodes.find((node) => node.props.style?.width === '380px')!;
  return { priceNode, period, innerRight: card.left + card.width - 40 };
}

function textContent(node: unknown): string[] {
  if (typeof node === 'string') return [node];
  if (Array.isArray(node)) return node.flatMap(textContent);
  if (node && typeof node === 'object' && 'props' in node) {
    return textContent((node as SatoriElement).props.children);
  }
  return [];
}

const render = (overrides: Record<string, unknown> = {}) =>
  pricingHighlight.render({ ...pricingHighlight.defaults, ...overrides });

describe('saas-pricing-highlight', () => {
  it('keeps the default price at 56px', async () => {
    expect((await layout('$29')).priceNode.props.style.fontSize).toBe('56px');
  });

  it.each(['$1,299.00', '$12,499.99', '$1,234,567.89'])('fits %s and the period inside the card', async (price) => {
    const { priceNode, period, innerRight } = await layout(price);
    expect(parseInt(priceNode.props.style.fontSize)).toBeLessThan(56);
    expect(period.left).toBeGreaterThanOrEqual(priceNode.left + priceNode.width);
    expect(period.left + period.width).toBeLessThanOrEqual(innerRight);
  });

  it('leaves out a cleared feature', () => {
    const shown = textContent(
      pricingHighlight.render({ ...pricingHighlight.defaults, feature1: '5 projects', feature2: 'Email support', feature3: '', feature4: '' }),
    );

    expect(shown).toEqual(expect.arrayContaining(['5 projects', 'Email support']));
    expect(shown).not.toContain('Advanced analytics');
    expect(shown).not.toContain('Custom integrations');
  });

  it('keeps the price when the period is cleared', () => {
    const shown = textContent(render({ price: '$499', period: '' }));

    expect(shown).toContain('$499');
    expect(shown).not.toContain('/month');
  });

  it('omits the price row when the price is cleared and keeps features', () => {
    const shown = textContent(render({ price: '', period: '/year' }));

    expect(shown).not.toContain('$29');
    expect(shown).not.toContain('/year');
    expect(shown).toContain('Unlimited projects');
    expect(shown).toContain('Custom integrations');
  });

  it('omits the plan badge when the plan name is cleared', () => {
    const shown = textContent(render({ planName: '' }));

    expect(shown).not.toContain('Pro');
    expect(shown).toContain('$29');
    expect(shown).toContain('Unlimited projects');
  });

  it('treats whitespace-only plan name, price, and period as blank', () => {
    const shown = textContent(render({ planName: '  ', price: '   ', period: ' \t ' }));

    expect(shown).not.toContain('Pro');
    expect(shown).not.toContain('$29');
    expect(shown).not.toContain('/month');
    expect(shown).toContain('Unlimited projects');
  });

  it('keeps the original default pricing output', () => {
    expect(textContent(render())).toEqual([
      'Simple, transparent pricing',
      'Pro',
      '$29',
      '/month',
      '+',
      'Unlimited projects',
      '+',
      'Priority support',
      '+',
      'Advanced analytics',
      '+',
      'Custom integrations',
    ]);
  });
});
