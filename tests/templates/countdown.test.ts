import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import countdown from '@/templates/event/countdown';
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
  countdown.render({ ...countdown.defaults, ...overrides }) as SatoriElement;

const renderHtml = (overrides: Record<string, string> = {}) =>
  renderToString(toReactNode(render(overrides)));

const hasText = (node: unknown, value: string) => textContent(node).includes(value);

describe('event-countdown', () => {
  it('keeps the defaults unchanged', () => {
    const root = render();
    const html = renderHtml();
    const values = textContent(root);

    expect(values).toContain('DevConf 2026');
    expect(values).toContain('15');
    expect(values).toContain('MAR');
    expect(values).toContain('2026');
    expect(values).toContain('Register Now');
    expect(values).toContain('San Francisco, CA');

    const day = elements(root).find(
      (element) => element.type === 'span' && textContent(element)[0] === '15',
    );
    expect(day?.props.style?.fontSize).toBe('180px');

    const backgroundDay = elements(root).find(
      (element) => element.props.style?.fontSize === '320px',
    );
    expect(backgroundDay).toBeDefined();
    expect(textContent(backgroundDay)[0]).toBe('15');

    const dateRow = elements(root).find(
      (element) => element.type === 'div' && element.props.style?.marginTop === '40px',
    );
    expect(dateRow).toBeDefined();
    expect(textContent(dateRow)).toEqual(expect.arrayContaining(['15', 'MAR', '2026']));
    expect(html).toContain('Register Now');
  });

  it('omits the day and faint background day when Day is cleared', () => {
    for (const blank of ['', '   ']) {
      const root = render({ day: blank });
      const values = textContent(root);

      expect(values).not.toContain('15');
      expect(values).toContain('MAR');
      expect(values).toContain('2026');
      expect(values).toContain('Register Now');
      expect(values).toContain('San Francisco, CA');
      expect(
        elements(root).find((element) => element.props.style?.fontSize === '320px'),
      ).toBeUndefined();
      expect(
        elements(root).find(
          (element) => element.type === 'span' && textContent(element)[0] === '15',
        ),
      ).toBeUndefined();
      const html = renderHtml({ day: blank });
      expect(html).not.toContain('>15<');
      expect(html).toContain('MAR');
    }
  });

  it('omits Month and Year individually when cleared', () => {
    for (const blank of ['', '   ']) {
      const noMonth = render({ month: blank });
      expect(hasText(noMonth, 'MAR')).toBe(false);
      expect(hasText(noMonth, '15')).toBe(true);
      expect(hasText(noMonth, '2026')).toBe(true);
      expect(renderHtml({ month: blank })).not.toContain('MAR');

      const noYear = render({ year: blank });
      expect(
        elements(noYear).find(
          (element) => element.type === 'span' && textContent(element)[0] === '2026',
        ),
      ).toBeUndefined();
      expect(hasText(noYear, 'MAR')).toBe(true);
      expect(hasText(noYear, '15')).toBe(true);

      const values = textContent(noYear);
      expect(values.filter((value) => value.includes('2026'))).toHaveLength(1);
    }
  });

  it('omits the date row only when Day, Month and Year are all blank', () => {
    const cleared = render({ day: '', month: '   ', year: '' });
    expect(
      elements(cleared).find(
        (element) => element.type === 'div' && element.props.style?.marginTop === '40px',
      ),
    ).toBeUndefined();
    const values = textContent(cleared);
    expect(values).not.toContain('15');
    expect(values).not.toContain('MAR');
    expect(values.filter((value) => value.includes('2026'))).toHaveLength(1);
    expect(values).toContain('Register Now');
    expect(values).toContain('San Francisco, CA');

    const onlyMonth = render({ day: '', year: '' });
    const dateRow = elements(onlyMonth).find(
      (element) => element.type === 'div' && element.props.style?.marginTop === '40px',
    );
    expect(dateRow).toBeDefined();
    expect(textContent(dateRow)).toContain('MAR');
  });

  it('omits the button when CTA Text is cleared', () => {
    for (const blank of ['', '   ']) {
      const root = render({ ctaText: blank });
      const values = textContent(root);
      expect(values).not.toContain('Register Now');
      expect(
        elements(root).find((element) => element.props.style?.borderRadius === '12px'),
      ).toBeUndefined();
      expect(values).toContain('San Francisco, CA');
      expect(values).toContain('15');
      expect(renderHtml({ ctaText: blank })).not.toContain('Register Now');
    }
  });

  it('keeps Location and Site Name in place when present', () => {
    const root = render({ siteName: 'conf.example.com' });
    const values = textContent(root);
    expect(values).toContain('San Francisco, CA');
    expect(values).toContain('conf.example.com');

    const cleared = render({ location: '', ctaText: '' });
    expect(textContent(cleared)).not.toContain('San Francisco, CA');
    expect(textContent(cleared)).toContain('DevConf 2026');
  });

  it('truncates long fields and sizes the day from its length', () => {
    const root = render({
      day: '123456789',
      month: 'A'.repeat(13),
      year: '1'.repeat(13),
      ctaText: 'C'.repeat(41),
      location: 'L'.repeat(61),
      siteName: 'S'.repeat(41),
    });
    const values = textContent(root);

    expect(values).toContain('1234567…');
    expect(values).toContain(`${'A'.repeat(11)}…`);
    expect(values).toContain(`${'1'.repeat(11)}…`);
    expect(values).toContain(`${'C'.repeat(39)}…`);
    expect(values).toContain(`${'L'.repeat(59)}…`);
    expect(values).toContain(`${'S'.repeat(39)}…`);
    expect(values.some((value) => value.length > 61)).toBe(false);

    const day = elements(root).find(
      (element) => element.type === 'span' && textContent(element)[0] === '1234567…',
    );
    expect(day?.props.style?.fontSize).toBe('120px');

    const shortDay = render({ day: 'ABCDE' });
    const shortDaySpan = elements(shortDay).find(
      (element) => element.type === 'span' && textContent(element)[0] === 'ABCDE',
    );
    expect(shortDaySpan?.props.style?.fontSize).toBe('180px');

    const mediumDay = render({ day: 'ABCDEF' });
    const mediumDaySpan = elements(mediumDay).find(
      (element) => element.type === 'span' && textContent(element)[0] === 'ABCDEF',
    );
    expect(mediumDaySpan?.props.style?.fontSize).toBe('120px');
  });

  it('uses the default when fields are undefined but keeps cleared fields blank', () => {
    const rendered = countdown.render({
      title: 'DevConf 2026',
    }) as SatoriElement;
    const values = textContent(rendered);
    expect(values).toContain('15');
    expect(values).toContain('MAR');
    expect(values).toContain('2026');
    expect(values).toContain('Register Now');

    const cleared = render({ day: '', month: '', year: '', ctaText: '' });
    expect(textContent(cleared)).not.toContain('Register Now');
  });
});
