import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import cleanCorporate from '@/templates/saas/clean-corporate';
import type { SatoriElement } from '@/templates/types';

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
  return cleanCorporate.render({ ...cleanCorporate.defaults, ...overrides }) as SatoriElement;
}

function renderHtml(overrides: Record<string, string> = {}) {
  return renderToString(toReactNode(render(overrides)));
}

function headerRow(root: SatoriElement): SatoriElement {
  return (root.props.children as SatoriElement[])[1];
}

describe('saas-clean-corporate', () => {
  it('hides the logo square and company name when Company Name is cleared and keeps Site Name on the right', () => {
    const root = render({ companyName: '', siteName: 'example.com' });
    const html = renderHtml({ companyName: '', siteName: 'example.com' });
    const header = headerRow(root);
    const headerChildren = header.props.children as SatoriElement[];

    expect(html).not.toContain('Acme Inc');
    expect(html).not.toContain('width:36px;height:36px');
    expect(html).toContain('example.com');
    expect(headerChildren).toHaveLength(1);
    expect(headerChildren[0].props.style?.marginLeft).toBe('auto');
  });

  it('treats a spaces-only Company Name as cleared', () => {
    const root = render({ companyName: '   ', siteName: 'example.com' });
    const html = renderHtml({ companyName: '   ', siteName: 'example.com' });
    const header = headerRow(root);
    const headerChildren = header.props.children as SatoriElement[];

    expect(html).not.toContain('Acme Inc');
    expect(html).not.toContain('width:36px;height:36px');
    expect(html).toContain('example.com');
    expect(headerChildren).toHaveLength(1);
    expect(headerChildren[0].props.style?.marginLeft).toBe('auto');
  });

  it('truncates long Company Name and Site Name to 40 chars on one line without pushing content off the card', () => {
    const overrides = {
      companyName: 'Global Enterprise Software Solutions International Incorporated',
      siteName: 'portal.global-enterprise-software-solutions.example.com',
    };

    const root = render(overrides);
    const html = renderHtml(overrides);
    const header = headerRow(root);
    const headerChildren = header.props.children as SatoriElement[];
    const companyArea = headerChildren[0];
    const companyNameSpan = (companyArea.props.children as SatoriElement[])[1];
    const siteNameSpan = headerChildren[1];

    expect(Array.from(String(companyNameSpan.props.children)).length).toBeLessThanOrEqual(40);
    expect(Array.from(String(siteNameSpan.props.children)).length).toBeLessThanOrEqual(40);
    expect(companyNameSpan.props.style?.whiteSpace).toBe('nowrap');
    expect(siteNameSpan.props.style?.whiteSpace).toBe('nowrap');
    expect(siteNameSpan.props.style?.flexShrink).toBe(0);
    expect(html).toContain('…');
    expect(html).toContain('Enterprise Solutions for Modern Teams');
    expect(html).toContain('Trusted by 500+ companies worldwide to streamline operations.');
    expect(html).toContain('Learn More');
  });

  it('keeps defaults unchanged', () => {
    const root = render();
    const html = renderHtml();
    const headerChildren = headerRow(root).props.children as SatoriElement[];
    const siteNameSpan = headerChildren[1];

    expect(headerChildren).toHaveLength(2);
    expect(siteNameSpan.props.style?.marginLeft).toBeUndefined();
    expect(html).toContain('Acme Inc');
    expect(html).toContain('acme.com');
    expect(html).toContain('Enterprise Solutions for Modern Teams');
    expect(html).toContain('Trusted by 500+ companies worldwide to streamline operations.');
    expect(html).toContain('Learn More');
  });
});
