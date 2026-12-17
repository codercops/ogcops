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
  });
});
