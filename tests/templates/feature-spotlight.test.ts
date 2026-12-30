import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import featureSpotlight from '@/templates/saas/feature-spotlight';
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
  return featureSpotlight.render({ ...featureSpotlight.defaults, ...overrides }) as SatoriElement;
}

function renderHtml(overrides: Record<string, string> = {}) {
  return renderToString(toReactNode(render(overrides)));
}

function iconBox(root: SatoriElement): SatoriElement {
  const iconArea = (root.props.children as SatoriElement[])[1];
  return iconArea.props.children as SatoriElement;
}

function textColumn(root: SatoriElement): SatoriElement {
  return (root.props.children as SatoriElement[])[2];
}

describe('saas-feature-spotlight', () => {
  it('hides the pill when Feature Label is cleared or whitespace-only and moves the title up', () => {
    for (const blank of ['', '   ']) {
      const root = render({ featureLabel: blank });
      const html = renderHtml({ featureLabel: blank });
      const columnChildren = textColumn(root).props.children as SatoriElement[];

      expect(columnChildren).toHaveLength(2);
      expect(columnChildren[0].type).toBe('h1');
      expect(textContent(root)).not.toContain('NEW FEATURE');
      expect(html).not.toContain('NEW FEATURE');
      expect(html).not.toContain('text-transform:uppercase');
    }
  });

  it('keeps defaults unchanged', () => {
    const root = render();
    const html = renderHtml();
    const columnChildren = textColumn(root).props.children as SatoriElement[];

    expect(columnChildren).toHaveLength(3);
    expect(columnChildren[0].type).toBe('div');
    expect(textContent(root)).toEqual(
      expect.arrayContaining(['NEW FEATURE', 'Instant Collaboration'])
    );
    expect(html).toContain('NEW FEATURE');
    expect(html).toContain('Instant Collaboration');
    const bolt = iconBox(root).props.children as SatoriElement;
    expect(bolt.type).toBe('svg');
    expect(bolt.props.width).toBe(72);
    expect(bolt.props.height).toBe(72);
  });

  it('uses the accent color for a typed Icon Symbol on dark and light backgrounds', () => {
    for (const bgColor of ['#09090b', '#ffffff']) {
      const root = render({ featureIcon: 'AI', bgColor, accentColor: '#22c55e' });
      const symbol = iconBox(root).props.children as SatoriElement;

      expect(symbol.type).toBe('span');
      expect(symbol.props.children).toBe('AI');
      expect(symbol.props.style).toMatchObject({
        color: '#22c55e',
        whiteSpace: 'nowrap',
        fontSize: '72px',
      });
    }
  });

  it('sizes 1-4 character symbols to fit on one line and truncates longer text', () => {
    const cases: [string, string, string][] = [
      ['W', 'W', '72px'],
      ['WW', 'WW', '72px'],
      ['WWW', 'WWW', '48px'],
      ['WWWW', 'WWWW', '36px'],
      ['Hello world', 'Hel…', '36px'],
    ];

    for (const [input, expectedText, expectedSize] of cases) {
      const root = render({ featureIcon: input });
      const symbol = iconBox(root).props.children as SatoriElement;

      expect(symbol.type).toBe('span');
      expect(symbol.props.children).toBe(expectedText);
      expect(symbol.props.style).toMatchObject({
        fontSize: expectedSize,
        color: featureSpotlight.defaults.accentColor,
        whiteSpace: 'nowrap',
      });
    }
  });
});
