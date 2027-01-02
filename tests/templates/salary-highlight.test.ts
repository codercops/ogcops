import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import salaryHighlight from '@/templates/job/salary-highlight';
import type { SatoriElement } from '@/templates/types';

function elements(node: unknown): SatoriElement[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!node || typeof node !== 'object' || !('type' in node)) return [];

  const element = node as SatoriElement;
  return [element, ...elements(element.props.children)];
}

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

const render = (overrides: Record<string, string> = {}) =>
  salaryHighlight.render({ ...salaryHighlight.defaults, ...overrides }) as SatoriElement;

const renderHtml = (overrides: Record<string, string> = {}) =>
  renderToString(toReactNode(render(overrides)));

const salarySpans = (root: SatoriElement) =>
  elements(root).filter(
    (element) =>
      element.type === 'span' && element.props.style?.fontFamily === 'JetBrains Mono, monospace',
  );

describe('job-salary-highlight', () => {
  it('keeps the defaults unchanged', () => {
    const root = render();
    const html = renderHtml();
    const values = textContent(root);

    expect(values).toContain('PayWell Inc');
    expect(values).toContain('Staff Engineer');
    expect(values).toContain('$150k');
    expect(values).toContain('$220k');
    expect(values).toContain('+ equity + bonus');
    expect(html).toContain('$150k');
    expect(html).toContain('$220k');

    const spans = salarySpans(root);
    expect(spans).toHaveLength(2);
    expect(spans.map((span) => span.props.style?.fontSize)).toEqual(['88px', '88px']);
  });

  it('renders the issue range in full at the reduced font size', () => {
    const overrides = {
      salaryMin: '150,000 USD a year',
      salaryMax: '220,000 USD a year',
    };
    const root = render(overrides);
    const html = renderHtml(overrides);
    const spans = salarySpans(root);
    const values = textContent(root);

    expect(values).toContain('150,000 USD a year');
    expect(values).toContain('220,000 USD a year');
    expect(html).toContain('150,000 USD a year');
    expect(html).toContain('220,000 USD a year');
    expect(values).not.toContain('150,000 USD a yea…');
    expect(values).not.toContain('220,000 USD a yea…');
    expect(spans.map((span) => textContent(span)[0])).toEqual([
      '150,000 USD a year',
      '220,000 USD a year',
    ]);
    expect(spans.map((span) => span.props.style?.fontSize)).toEqual(['44px', '44px']);
  });

  it('uses the same font size for both values in every length bucket', () => {
    const cases: { min: string; max: string; total: number; size: string }[] = [
      { min: 'A'.repeat(9), max: 'B'.repeat(10), total: 19, size: '88px' },
      { min: 'A'.repeat(13), max: 'B'.repeat(13), total: 26, size: '64px' },
      { min: 'A'.repeat(19), max: 'B'.repeat(19), total: 38, size: '44px' },
      { min: 'A'.repeat(24), max: 'B'.repeat(24), total: 48, size: '34px' },
    ];

    for (const { min, max, total, size } of cases) {
      expect(min.length + max.length).toBe(total);
      const spans = salarySpans(render({ salaryMin: min, salaryMax: max }));
      const sizes = spans.map((span) => span.props.style?.fontSize);
      expect(spans).toHaveLength(2);
      expect(sizes).toEqual([size, size]);
    }
  });

  it('caps Salary Min and Salary Max to 24 characters each', () => {
    const longMin = 'A'.repeat(26);
    const longMax = 'B'.repeat(26);
    const root = render({ salaryMin: longMin, salaryMax: longMax });
    const spans = salarySpans(root);
    const values = spans.map((span) => textContent(span)[0]);

    expect(values[0]).toBe(`${'A'.repeat(23)}…`);
    expect(values[1]).toBe(`${'B'.repeat(23)}…`);
    expect(values[0].length).toBe(24);
    expect(values[1].length).toBe(24);
    expect(textContent(root)).not.toContain(longMin);
    expect(textContent(root)).not.toContain(longMax);
  });

  it('truncates Company over 60 and Additional Comp over 80 characters', () => {
    const longCompany = 'C'.repeat(61);
    const longExtras = 'E'.repeat(81);
    const overrides = { company: longCompany, extras: longExtras };
    const root = render(overrides);
    const html = renderHtml(overrides);
    const values = textContent(root);

    const expectedCompany = `${'C'.repeat(59)}…`;
    const expectedExtras = `${'E'.repeat(79)}…`;
    expect(values).toContain(expectedCompany);
    expect(values).toContain(expectedExtras);
    expect(expectedCompany.length).toBe(60);
    expect(expectedExtras.length).toBe(80);
    expect(values).not.toContain(longCompany);
    expect(values).not.toContain(longExtras);
    expect(html).not.toContain(longCompany);
    expect(html).not.toContain(longExtras);
  });

  it('does not truncate values at the caps', () => {
    const min = 'A'.repeat(24);
    const max = 'B'.repeat(24);
    const company = 'C'.repeat(60);
    const extras = 'E'.repeat(80);
    const values = textContent(
      render({ salaryMin: min, salaryMax: max, company, extras })
    );
    expect(values).toContain(min);
    expect(values).toContain(max);
    expect(values).toContain(company);
    expect(values).toContain(extras);
  });
});
