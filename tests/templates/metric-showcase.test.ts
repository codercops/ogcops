import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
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

function toReactNode(node: unknown): React.ReactNode {
  if (node == null || typeof node === 'string' || typeof node === 'number' || typeof node === 'boolean') {
    return node;
  }
  if (Array.isArray(node)) return node.map(toReactNode);
  if (typeof node !== 'object' || !('type' in node) || !('props' in node)) return null;

  const element = node as { type: string; props: Record<string, unknown> & { children?: unknown } };
  const { children, ...props } = element.props;
  return React.createElement(
    element.type,
    props as React.HTMLAttributes<HTMLElement>,
    toReactNode(children)
  );
}

function render(overrides: Record<string, string> = {}) {
  return metricShowcase.render({ ...metricShowcase.defaults, ...overrides }) as SatoriElement;
}

function renderHtml(overrides: Record<string, string> = {}) {
  return renderToString(toReactNode(render(overrides)));
}

function statsRow(root: SatoriElement): SatoriElement | undefined {
  return (root.props.children as SatoriElement[]).find((child) => child.props.style?.borderTop);
}

function heroSection(root: SatoriElement): SatoriElement {
  return (root.props.children as SatoriElement[])[1];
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

  it('shows 4.2B with no label line when Number Label is cleared', () => {
    const root = render({ bigNumber: '4.2B', numberLabel: '' });
    const html = renderHtml({ bigNumber: '4.2B', numberLabel: '' });
    const hero = heroSection(root);

    expect(html).toContain('4.2B');
    expect(html).not.toContain('requests processed daily');
    expect(hero.props.children).toHaveLength(1);
    expect(hero.props.style?.flex).toBe(1);
    expect(statsRow(root)).toBeDefined();
  });

  it('leaves no number behind when Big Number is cleared or whitespace-only', () => {
    for (const blank of ['', '   ']) {
      const root = render({ bigNumber: blank });
      const html = renderHtml({ bigNumber: blank });
      const hero = heroSection(root);

      expect(html).not.toContain('10M+');
      expect(html).toContain('requests processed daily');
      expect(hero.props.children).toHaveLength(1);
      expect(hero.props.style?.flex).toBe(1);
      expect(statsRow(root)).toBeDefined();
    }
  });

  it('truncates long text to single lines without overlap and keeps the stats row at the bottom', () => {
    const overrides = {
      title: 'Enterprise Observability Platform Built for Global Scale',
      bigNumber: '123,456,789,012+',
      numberLabel: 'API requests, background jobs, and webhook deliveries processed every single day across all regions',
      stat1Value: '99.999999999%',
      stat1Label: 'Multi-region service availability SLA',
      stat2Value: '<12.3456789ms',
      stat2Label: 'Global edge p99 response latency',
      siteName: 'observability.enterprise-analytics-platform.example.com',
    };

    const root = render(overrides);
    const html = renderHtml(overrides);
    const children = root.props.children as SatoriElement[];
    const topRow = children[0];
    const hero = children[1];
    const bottomRow = children[2];

    const siteNameNode = (topRow.props.children as SatoriElement[])[1];
    const bigNumberNode = (hero.props.children as SatoriElement[])[0];
    const numberLabelNode = (hero.props.children as SatoriElement[])[1];
    const stat1Node = (bottomRow.props.children as SatoriElement[])[0];
    const stat1ValueNode = (stat1Node.props.children as SatoriElement[])[0];
    const stat1LabelNode = (stat1Node.props.children as SatoriElement[])[1];

    expect(Array.from(String(bigNumberNode.props.children)).length).toBeLessThanOrEqual(14);
    expect(Array.from(String(numberLabelNode.props.children)).length).toBeLessThanOrEqual(70);
    expect(Array.from(String(stat1ValueNode.props.children)).length).toBeLessThanOrEqual(12);
    expect(Array.from(String(stat1LabelNode.props.children)).length).toBeLessThanOrEqual(24);
    expect(Array.from(String(siteNameNode.props.children)).length).toBeLessThanOrEqual(40);

    expect(bigNumberNode.props.style?.whiteSpace).toBe('nowrap');
    expect(numberLabelNode.props.style?.whiteSpace).toBe('nowrap');
    expect(stat1ValueNode.props.style?.whiteSpace).toBe('nowrap');
    expect(stat1LabelNode.props.style?.whiteSpace).toBe('nowrap');
    expect(siteNameNode.props.style?.whiteSpace).toBe('nowrap');
    expect(siteNameNode.props.style?.flexShrink).toBe(0);

    expect(hero.props.style?.flex).toBe(1);
    expect(bottomRow).toBe(statsRow(root));
    expect(html).toContain('…');
  });

  it('keeps defaults unchanged', () => {
    const html = renderHtml();

    expect(html).toContain('Built for Scale');
    expect(html).toContain('10M+');
    expect(html).toContain('requests processed daily');
    expect(html).toContain('99.9%');
    expect(html).toContain('Uptime');
    expect(html).toContain('&lt;50ms');
    expect(html).toContain('Latency');
  });
});
