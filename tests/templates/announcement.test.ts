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
    const bottomRowChildren = contentChildren[3].props.children as SatoriElement[];

    expect(contentChildren).toHaveLength(4);
    expect(topRowChildren).toHaveLength(2);
    expect(textContent(root)).toEqual(
      expect.arrayContaining([
        'Introducing',
        'v1.0',
        'Your Product Name',
        'Launching March 2026',
      ])
    );
    expect(textContent(topRowChildren[0])).toEqual(['Introducing']);
    expect(textContent(topRowChildren[1])).toEqual(['v1.0']);
    expect(textContent(bottomRowChildren[0])).toEqual(['Launching March 2026']);
    expect(html).toContain('Introducing');
    expect(html).toContain('v1.0');
    expect(html).not.toContain('…');
  });

  it('truncates long Prefix Text and Version above the title on one line', () => {
    const root = render({ prefix: 'P'.repeat(60), version: 'V'.repeat(30) });
    const contentChildren = contentColumn(root).props.children as SatoriElement[];
    const topRow = contentChildren[0];
    const topRowChildren = topRow.props.children as SatoriElement[];

    expect(topRow.type).toBe('div');
    expect(contentChildren[1].type).toBe('h1');
    expect(topRow.props.style).toMatchObject({
      display: 'flex',
      alignItems: 'center',
      gap: '16px',
      marginBottom: '20px',
    });
    expect(topRow.props.style.flexWrap).not.toBe('wrap');
    expect(topRowChildren).toHaveLength(2);
    expect(textContent(topRowChildren[0])).toEqual([`${'P'.repeat(49)}…`]);
    expect(textContent(topRowChildren[1])).toEqual([`${'V'.repeat(19)}…`]);
    expect(textContent(topRowChildren[0])[0]).not.toContain('\n');
    expect(textContent(topRowChildren[1])[0]).not.toContain('\n');
  });

  it('truncates long Launch Date and Site Name below the description on one line', () => {
    const root = render({ launchDate: 'L'.repeat(50), siteName: 'S'.repeat(60) });
    const contentChildren = contentColumn(root).props.children as SatoriElement[];
    const bottomRow = contentChildren[3];
    const bottomRowChildren = bottomRow.props.children as SatoriElement[];

    expect(contentChildren[2].type).toBe('p');
    expect(bottomRow.type).toBe('div');
    expect(bottomRow.props.style).toMatchObject({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: '40px',
    });
    expect(bottomRow.props.style.flexWrap).not.toBe('wrap');
    expect(bottomRowChildren).toHaveLength(2);
    expect(textContent(bottomRowChildren[0])).toEqual([`Launching ${'L'.repeat(29)}…`]);
    expect(textContent(bottomRowChildren[1])).toEqual([`${'S'.repeat(39)}…`]);
    expect(textContent(bottomRowChildren[0])[0]).not.toContain('\n');
    expect(textContent(bottomRowChildren[1])[0]).not.toContain('\n');
  });

  it('keeps the description below the title without overlap', () => {
    const root = render({ title: 'T'.repeat(60), description: 'D'.repeat(200) });
    const contentChildren = contentColumn(root).props.children as SatoriElement[];
    const title = contentChildren[1];
    const description = contentChildren[2];

    expect(title.type).toBe('h1');
    expect(description.type).toBe('p');
    expect(contentChildren.indexOf(title)).toBeLessThan(contentChildren.indexOf(description));
    expect(title.props.style.position).toBeUndefined();
    expect(description.props.style.position).toBeUndefined();
    expect(description.props.style.margin).toBe(0);
    expect(description.props.style.marginTop).toBe('20px');
    expect(textContent(title)).toEqual([`${'T'.repeat(49)}…`]);
    expect(textContent(description)).toEqual([`${'D'.repeat(119)}…`]);
  });

  it('keeps a 29-character Launch Date in full', () => {
    const date = 'Wednesday, September 30, 2026';
    const root = render({ launchDate: date });

    expect(textContent(root)).toContain(`Launching ${date}`);
    expect(renderHtml({ launchDate: date })).toContain(date);
  });
});
