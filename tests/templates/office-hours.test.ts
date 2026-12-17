import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import officeHours from '@/templates/event/office-hours';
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
  return officeHours.render({ ...officeHours.defaults, ...overrides }) as SatoriElement;
}

function renderHtml(overrides: Record<string, string> = {}) {
  return renderToString(toReactNode(render(overrides)));
}

function contentColumn(root: SatoriElement): SatoriElement {
  return (root.props.children as SatoriElement[])[1];
}

const scheduleText = 'Every Thursday · 17:00 to 18:00 IST';

describe('event-office-hours', () => {
  it('leaves no schedule line when Schedule is cleared and moves host and topic up under the title', () => {
    const root = render({ schedule: '' });
    const html = renderHtml({ schedule: '' });
    const contentChildren = contentColumn(root).props.children as SatoriElement[];

    expect(contentChildren).toHaveLength(3);
    expect(contentChildren[0].type).toBe('h1');
    expect(textContent(contentChildren[1])).toEqual(expect.arrayContaining(['Priya Shah', '· Maintainer']));
    expect(textContent(contentChildren[2])).toEqual(['Bring your PR questions']);
    expect(textContent(root)).not.toContain(scheduleText);
    expect(html).not.toContain(scheduleText);
  });

  it('treats a Schedule of only spaces as cleared', () => {
    const root = render({ schedule: '   ' });
    const html = renderHtml({ schedule: '   ' });
    const contentChildren = contentColumn(root).props.children as SatoriElement[];

    expect(contentChildren).toHaveLength(3);
    expect(contentChildren[0].type).toBe('h1');
    expect(textContent(contentChildren[1])).toEqual(expect.arrayContaining(['Priya Shah', '· Maintainer']));
    expect(textContent(contentChildren[2])).toEqual(['Bring your PR questions']);
    expect(textContent(root)).not.toContain(scheduleText);
    expect(html).not.toContain(scheduleText);
  });

  it('keeps defaults unchanged', () => {
    const root = render();
    const html = renderHtml();
    const contentChildren = contentColumn(root).props.children as SatoriElement[];

    expect(contentChildren).toHaveLength(4);
    expect(contentChildren[0].type).toBe('h1');
    expect(contentChildren[1].type).toBe('span');
    expect(textContent(root)).toEqual(
      expect.arrayContaining([
        'Ask the maintainers',
        scheduleText,
        'Priya Shah',
        '· Maintainer',
        'Bring your PR questions',
        'Join on Discord',
      ])
    );
    expect(html).toContain('Ask the maintainers');
    expect(html).toContain(scheduleText);
    expect(html).toContain('Priya Shah');
    expect(html).toContain('Maintainer');
    expect(html).toContain('Bring your PR questions');
    expect(html).toContain('Join on Discord');
  });
});
