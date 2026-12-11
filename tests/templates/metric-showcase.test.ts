import { describe, expect, it } from 'vitest';
import metricShowcase from '@/templates/saas/metric-showcase';
import type { SatoriElement } from '@/templates/types';

function textContent(node: unknown): string[] {
  if (typeof node === 'string') return [node];
  if (Array.isArray(node)) return node.flatMap(textContent);
  if (node && typeof node === 'object' && 'props' in node) {
    return textContent((node as SatoriElement).props.children);
  }
  return [];
}

function render(overrides: Record<string, string> = {}) {
  return metricShowcase.render({ ...metricShowcase.defaults, ...overrides }) as SatoriElement;
}

function statsRow(root: SatoriElement): SatoriElement | undefined {
  return (root.props.children as SatoriElement[]).find((child) => child.props.style?.borderTop);
}

describe('saas-metric-showcase', () => {
  it('shows both stats by default', () => {
    expect(statsRow(render())!.props.children).toHaveLength(2);
    expect(textContent(render())).toEqual(expect.arrayContaining(['99.9%', 'Uptime', '<50ms', 'Latency']));
  });

  it('leaves out a cleared stat instead of bringing back its sample value', () => {
    const root = render({ stat2Value: '', stat2Label: '' });
    const shown = textContent(root);

    expect(statsRow(root)!.props.children).toHaveLength(1);
    expect(shown).toContain('99.9%');
    expect(shown).not.toContain('<50ms');
    expect(shown).not.toContain('Latency');
  });

  it('removes the row and its border when both stats are cleared', () => {
    const root = render({ stat1Value: '', stat2Value: '' });

    expect(statsRow(root)).toBeUndefined();
    expect(textContent(root)).toEqual(expect.arrayContaining(['10M+', 'requests processed daily']));
  });

  it('shows a value on its own when its label is cleared', () => {
    const shown = textContent(render({ stat1Label: '' }));

    expect(shown).toContain('99.9%');
    expect(shown).not.toContain('Uptime');
  });
});
