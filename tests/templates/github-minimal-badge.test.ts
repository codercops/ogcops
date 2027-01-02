import { describe, expect, it } from 'vitest';
import githubMinimalBadge from '@/templates/github/minimal-badge';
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

const render = (overrides: Record<string, unknown> = {}) =>
  githubMinimalBadge.render({ ...githubMinimalBadge.defaults, ...overrides });

const iconBox = (rendered: unknown) =>
  elements(rendered).find(
    (element) =>
      element.type === 'div' &&
      element.props.style?.width === '80px' &&
      element.props.style?.height === '80px',
  );

const heading = (rendered: unknown) => elements(rendered).find((element) => element.type === 'h1');

const badgeSpan = (rendered: unknown) =>
  elements(rendered).find(
    (element) =>
      element.type === 'span' &&
      element.props.style?.fontWeight === 600 &&
      element.props.style?.fontSize === '14px',
  );

describe('github-minimal-badge', () => {
  it('renders defaults unchanged', () => {
    const rendered = render();

    expect(rendered.props.style).toMatchObject({
      width: '1200px',
      height: '630px',
      background: '#fafafa',
      fontFamily: 'Inter, sans-serif',
    });

    const box = iconBox(rendered);
    expect(box?.props.style).toMatchObject({
      width: '80px',
      height: '80px',
      borderRadius: '20px',
      background: '#0969da10',
      border: '2px solid #0969da25',
      marginBottom: '28px',
    });
    const hexagon = elements(box).find((element) => element.type === 'svg');
    expect(hexagon?.props).toMatchObject({
      width: 36,
      height: 36,
      stroke: '#0969da',
    });

    const title = heading(rendered);
    expect(textContent(title)).toEqual(['my-project']);
    expect(title?.props.style).toMatchObject({
      fontSize: '56px',
      fontWeight: 800,
      color: '#1f2328',
      lineHeight: 1.1,
      margin: 0,
      textAlign: 'center',
      letterSpacing: '-0.02em',
    });

    const description = elements(rendered).find((element) => element.type === 'p');
    expect(textContent(description)).toEqual([
      'A lightweight, zero-dependency utility library.',
    ]);
    expect(description?.props.style).toMatchObject({
      fontSize: '20px',
      color: '#1f232877',
      lineHeight: 1.5,
      margin: 0,
      marginTop: '14px',
      textAlign: 'center',
      maxWidth: '650px',
    });

    const badge = badgeSpan(rendered);
    expect(textContent(badge)).toEqual(['Open Source']);
    expect(badge?.props.style).toMatchObject({
      fontSize: '14px',
      fontWeight: 600,
      color: '#0969da',
    });
  });

  it('keeps 1 to 4 character icons on one line and truncates longer text to 4 characters', () => {
    const cases: [string, string, string][] = [
      ['W', 'W', '36px'],
      ['WW', 'WW', '36px'],
      ['WWW', 'WWW', '24px'],
      ['WWWW', 'WWWW', '18px'],
      ['Hello world', 'Hel…', '18px'],
    ];

    for (const [input, expectedText, expectedSize] of cases) {
      const rendered = render({ icon: input });
      const symbol = elements(iconBox(rendered)).find((element) => element.type === 'span');

      expect(symbol?.props.children).toBe(expectedText);
      expect(symbol?.props.style).toMatchObject({
        fontSize: expectedSize,
        color: githubMinimalBadge.defaults.accentColor,
        whiteSpace: 'nowrap',
      });
    }
  });

  it('truncates long repository names to 50 characters on one line', () => {
    const rendered = render({ repoName: 'A'.repeat(60) });
    const title = heading(rendered);

    expect(textContent(title)).toEqual([`${'A'.repeat(49)}…`]);
    expect(title?.props.style.fontSize).toBe('38px');
  });

  it('truncates long badge text to 40 characters on one line', () => {
    const rendered = render({ badge: 'B'.repeat(60) });
    const badge = badgeSpan(rendered);

    expect(textContent(badge)).toEqual([`${'B'.repeat(39)}…`]);
  });
});
