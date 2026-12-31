import { describe, expect, it } from 'vitest';
import React, { type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import testimonialBanner from '@/templates/saas/testimonial-banner';

type BannerElement = {
  type: string;
  props: {
    style?: Record<string, unknown>;
    children?: unknown;
  };
};

function elements(node: unknown): BannerElement[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (node && typeof node === 'object' && 'props' in node && 'type' in node) {
    const element = node as BannerElement;
    return [element, ...elements(element.props.children)];
  }
  return [];
}

function textContent(node: unknown): string[] {
  if (typeof node === 'string') return [node];
  if (Array.isArray(node)) return node.flatMap(textContent);
  if (node && typeof node === 'object' && 'props' in node) {
    return textContent((node as BannerElement).props.children);
  }
  return [];
}

function toReactNode(node: unknown, key?: number): ReactNode {
  if (Array.isArray(node)) return node.map((child, index) => toReactNode(child, index));
  if (typeof node === 'string' || typeof node === 'number') return node;
  if (node && typeof node === 'object' && 'props' in node && 'type' in node) {
    const element = node as BannerElement;
    return React.createElement(element.type, { key }, toReactNode(element.props.children));
  }
  return null;
}

const tree = (overrides: Record<string, string> = {}) =>
  testimonialBanner.render({ ...testimonialBanner.defaults, ...overrides });
const html = (overrides: Record<string, string> = {}) => renderToString(toReactNode(tree(overrides)));

function bottomRow(rendered: unknown): BannerElement | undefined {
  return elements(rendered).find((element) => element.props.style?.borderTop === '1px solid #FFFFFF12');
}

function stars(rendered: unknown): BannerElement | undefined {
  return elements(rendered).find(
    (element) => element.props.style?.gap === '6px' && element.props.style?.marginBottom === '28px'
  );
}

function starCount(rendered: unknown): number {
  const children = stars(rendered)?.props.children;
  return Array.isArray(children) ? children.length : 0;
}

function avatar(rendered: unknown): BannerElement | undefined {
  return elements(rendered).find(
    (element) =>
      element.props.style?.width === '48px' &&
      element.props.style?.height === '48px' &&
      element.props.style?.borderRadius === '50%'
  );
}

describe('saas-testimonial-banner', () => {
  it('hides a cleared role while keeping the customer name', () => {
    const rendered = tree({ customerRole: '' });
    const output = html({ customerRole: '' });

    expect(output).toContain('Sarah Chen');
    expect(output).not.toContain('CTO at TechCorp');
    expect(textContent(rendered)).toContain('Sarah Chen');
    expect(textContent(rendered)).not.toContain('CTO at TechCorp');
    expect(avatar(rendered)).toBeDefined();
  });

  it('hides a cleared name and avatar while keeping a set role', () => {
    const rendered = tree({ customerName: '', customerRole: 'Principal Engineer' });
    const output = html({ customerName: '', customerRole: 'Principal Engineer' });

    expect(output).toContain('Principal Engineer');
    expect(output).not.toContain('Sarah Chen');
    expect(textContent(rendered)).toContain('Principal Engineer');
    expect(textContent(rendered)).not.toContain('Sarah Chen');
    expect(avatar(rendered)).toBeUndefined();
  });

  it('keeps the site name on the right when the name and role are blank', () => {
    const rendered = tree({ customerName: '', customerRole: '', siteName: 'example.com' });
    const row = bottomRow(rendered);

    expect(html({ customerName: '', customerRole: '', siteName: 'example.com' })).toContain('example.com');
    expect(avatar(rendered)).toBeUndefined();
    expect(Array.isArray(row?.props.children) ? row.props.children : []).toEqual([
      expect.objectContaining({
        type: 'span',
        props: expect.objectContaining({
          children: 'example.com',
          style: expect.objectContaining({ marginLeft: 'auto' }),
        }),
      }),
    ]);
  });

  it('removes the bottom row when name, role, and site name are blank', () => {
    const rendered = tree({ customerName: '', customerRole: '', siteName: '' });
    const output = html({ customerName: '', customerRole: '', siteName: '' });

    expect(bottomRow(rendered)).toBeUndefined();
    expect(textContent(rendered)).toEqual([
      '“',
      '"This product completely transformed how our team works. We shipped 3x faster in the first month."',
    ]);
    expect(output).toContain('This product completely transformed');
    expect(starCount(rendered)).toBe(5);
  });

  it('caps long name, role and site name and keeps the site name on one line', () => {
    const rendered = tree({
      customerName: 'A'.repeat(80),
      customerRole: 'B'.repeat(120),
      siteName: 'C'.repeat(80),
    });
    const texts = textContent(rendered);
    const site = elements(rendered).find(
      (element) => element.type === 'span' && typeof element.props.children === 'string' && element.props.children.startsWith('C')
    );

    expect(texts).toContain(`${'A'.repeat(39)}…`);
    expect(texts).toContain(`${'B'.repeat(59)}…`);
    expect(texts).toContain(`${'C'.repeat(39)}…`);
    expect(texts).not.toContain('A'.repeat(80));
    expect(texts).not.toContain('B'.repeat(120));
    expect(texts).not.toContain('C'.repeat(80));
    expect(site?.props.style).toMatchObject({ whiteSpace: 'nowrap', flexShrink: 0 });
    expect(bottomRow(rendered)).toBeDefined();
  });

  it('renders the default testimonial content and bottom-row styling unchanged', () => {
    const rendered = tree();
    const output = html();
    const row = bottomRow(rendered);

    expect(textContent(rendered)).toEqual([
      '“',
      '"This product completely transformed how our team works. We shipped 3x faster in the first month."',
      'S',
      'Sarah Chen',
      'CTO at TechCorp',
    ]);
    expect(output).toContain('Sarah Chen');
    expect(output).toContain('CTO at TechCorp');
    expect(avatar(rendered)).toBeDefined();
    expect(row?.props.style).toMatchObject({
      paddingTop: '32px',
      borderTop: '1px solid #FFFFFF12',
    });
    expect(starCount(rendered)).toBe(5);
  });
});
