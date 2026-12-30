import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import announcement from '@/templates/product/announcement';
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
  return announcement.render({ ...announcement.defaults, ...overrides }) as SatoriElement;
}

function renderHtml(overrides: Record<string, string> = {}) {
  return renderToString(toReactNode(render(overrides)));
}

function contentColumn(root: SatoriElement): SatoriElement {
  return (root.props.children as SatoriElement[])[2];
}

describe('product-announcement', () => {
  it('hides the Prefix Text word when cleared or whitespace-only while keeping the version chip', () => {
    for (const blank of ['', '   ']) {
      const root = render({ prefix: blank });
      const html = renderHtml({ prefix: blank });
      const topRow = (contentColumn(root).props.children as SatoriElement[])[0];
      const topRowChildren = topRow.props.children as SatoriElement[];

      expect(topRowChildren).toHaveLength(1);
      expect(textContent(topRowChildren[0])).toEqual(['v1.0']);
      expect(html).not.toContain('Introducing');
      expect(html).not.toContain('font-style:italic');
      expect(html).toContain('v1.0');
    }
  });

  it('hides the top row only when both Prefix Text and version are blank', () => {
    for (const blank of ['', '   ']) {
      const root = render({ prefix: blank, version: blank });
      const html = renderHtml({ prefix: blank, version: blank });
      const contentChildren = contentColumn(root).props.children as SatoriElement[];

      expect(contentChildren).toHaveLength(3);
      expect(contentChildren[0].type).toBe('h1');
      expect(html).not.toContain('Introducing');
      expect(html).not.toContain('v1.0');
      expect(html).not.toContain('font-style:italic');
    }
  });

  it('keeps defaults unchanged', () => {
    const root = render();
    const html = renderHtml();
    const contentChildren = contentColumn(root).props.children as SatoriElement[];
    const topRowChildren = contentChildren[0].props.children as SatoriElement[];

    expect(contentChildren).toHaveLength(4);
    expect(topRowChildren).toHaveLength(2);
    expect(textContent(root)).toEqual(
      expect.arrayContaining(['Introducing', 'v1.0', 'Your Product Name'])
    );
    expect(html).toContain('Introducing');
    expect(html).toContain('v1.0');
  });
});
