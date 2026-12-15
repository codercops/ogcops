import { describe, expect, it } from 'vitest';
import React, { type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import skillsRadar from '@/templates/developer/skills-radar';

type RadarElement = {
  type: string;
  props: {
    style?: Record<string, unknown>;
    children?: unknown;
  };
};

function elements(node: unknown): RadarElement[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (node && typeof node === 'object' && 'props' in node && 'type' in node) {
    const element = node as RadarElement;
    return [element, ...elements(element.props.children)];
  }
  return [];
}

function textContent(node: unknown): string[] {
  if (typeof node === 'string') return [node];
  if (Array.isArray(node)) return node.flatMap(textContent);
  if (node && typeof node === 'object' && 'props' in node) {
    return textContent((node as RadarElement).props.children);
  }
  return [];
}

function toReactNode(node: unknown, key?: number): ReactNode {
  if (Array.isArray(node)) {
    return node.map((child, index) => toReactNode(child, index));
  }
  if (typeof node === 'string' || typeof node === 'number') return node;
  if (node && typeof node === 'object' && 'props' in node && 'type' in node) {
    const element = node as RadarElement;
    return React.createElement(element.type, { key }, toReactNode(element.props.children));
  }
  return null;
}

function renderHtml(tree: unknown): string {
  return renderToString(toReactNode(tree));
}

function chart(tree: unknown): RadarElement | undefined {
  return elements(tree).find(
    (element) => element.props.style?.width === '520px' && element.props.style?.height === '630px'
  );
}

function skillLabels(tree: unknown): RadarElement[] {
  return elements(chart(tree)).filter(
    (element) => element.props.style?.position === 'absolute' && element.props.style?.width === '100px'
  );
}

function skillDots(tree: unknown): RadarElement[] {
  return elements(chart(tree)).filter(
    (element) =>
      element.props.style?.width === '16px' &&
      element.props.style?.height === '16px' &&
      element.props.style?.border === `3px solid ${skillsRadar.defaults.bgColor}`
  );
}

function skillBars(tree: unknown): RadarElement | undefined {
  return elements(tree).find(
    (element) =>
      element.props.style?.flexDirection === 'column' &&
      element.props.style?.gap === '12px' &&
      element.props.style?.marginTop === '36px'
  );
}

function expectEvenSpacing(
  points: RadarElement[],
  centerX: number,
  centerY: number,
  offsetX: number,
  offsetY: number
) {
  const angles = points
    .map((point) => {
      const style = point.props.style ?? {};
      const x = Number.parseFloat(String(style.left)) + offsetX;
      const verticalOffset = style.alignItems === 'flex-end' ? 26 : offsetY;
      const y = Number.parseFloat(String(style.top)) + verticalOffset;
      return (Math.atan2(y - centerY, x - centerX) + 2 * Math.PI) % (2 * Math.PI);
    })
    .sort((a, b) => a - b);
  const step = (2 * Math.PI) / angles.length;

  angles.forEach((angle, index) => {
    const next = angles[(index + 1) % angles.length] + (index === angles.length - 1 ? 2 * Math.PI : 0);
    expect(next - angle).toBeCloseTo(step, 5);
  });
}

const tree = (overrides: Record<string, string> = {}) =>
  skillsRadar.render({ ...skillsRadar.defaults, ...overrides });

describe('developer-skills-radar', () => {
  it('omits cleared skills and spaces the remaining chart labels and dots evenly', () => {
    const rendered = tree({ skill4: '   ', skill5: '' });
    const html = renderHtml(rendered);
    const labels = skillLabels(rendered);
    const bars = skillBars(rendered);

    expect(labels).toHaveLength(3);
    expect(skillDots(rendered)).toHaveLength(3);
    expect(labels.map((label) => textContent(label))).toEqual([['Frontend'], ['Backend'], ['DevOps']]);
    expectEvenSpacing(skillDots(rendered), 230, 260, 8, 8);
    expectEvenSpacing(labels, 230, 260, 50, 10);
    expect(Array.isArray(bars?.props.children) ? bars.props.children : []).toHaveLength(3);
    expect(html).toContain('Frontend');
    expect(html).toContain('Backend');
    expect(html).toContain('DevOps');
    expect(html).not.toContain('Design');
    expect(html).not.toContain('Testing');
    expect(html).not.toContain('Skill 4');
    expect(html).not.toContain('Skill 5');
  });

  it('omits the chart and bars when all skills are cleared', () => {
    const rendered = tree({
      skill1: '',
      skill2: '',
      skill3: '',
      skill4: '',
      skill5: '',
    });
    const html = renderHtml(rendered);

    expect(textContent(rendered)).toEqual(['SKILLS OVERVIEW', 'Jane Smith', 'Full-Stack Developer']);
    expect(html).toContain('SKILLS OVERVIEW');
    expect(html).toContain('Jane Smith');
    expect(html).toContain('Full-Stack Developer');
    expect(chart(rendered)).toBeUndefined();
    expect(skillBars(rendered)).toBeUndefined();
  });

  it.each([40, 330])('truncates %i-character labels in the element tree', (length) => {
    const fullLabel = 'S'.repeat(length);
    const rendered = tree({ skill1: fullLabel });
    const label = `${'S'.repeat(19)}…`;
    const chartLabel = skillLabels(rendered)[0];
    const html = renderHtml(rendered);

    expect(textContent(chartLabel)).toEqual([label]);
    expect(textContent(rendered)).not.toContain(fullLabel);
    expect(html).toContain(label);
    expect(html).not.toContain(fullLabel);
  });

  it('anchors above-center labels so a single line keeps its default vertical position', () => {
    const topLabel = skillLabels(tree())[0];
    const labelStyle = topLabel.props.style ?? {};
    const text = elements(topLabel).find((element) => element.type === 'span');

    expect(labelStyle.top).toBe('54px');
    expect(labelStyle.height).toBe('32px');
    expect(labelStyle.alignItems).toBe('flex-end');
    expect(Number.parseFloat(String(labelStyle.top)) + 32 - 16).toBe(70);
    expect(text?.props.style?.lineHeight).toBe('16px');
  });

  it('moves the left and right labels up for a four-skill chart', () => {
    const labels = skillLabels(tree({ skill2: 'Kubernetes', skill4: 'GraphQL', skill5: '' }));

    expect(textContent(labels[1])).toContain('Kubernetes');
    expect(textContent(labels[3])).toContain('GraphQL');
    expect(labels[1].props.style?.top).toBe('230px');
    expect(labels[3].props.style?.top).toBe('230px');
    expect(labels[0].props.style?.top).toBe('54px');
    expect(labels[2].props.style?.top).toBe('430px');
  });

  it('renders all five default skills', () => {
    const rendered = tree();
    const html = renderHtml(rendered);
    const defaults = ['Frontend', 'Backend', 'DevOps', 'Design', 'Testing'];
    const bars = skillBars(rendered);

    expect(skillLabels(rendered).map((label) => textContent(label))).toEqual(defaults.map((name) => [name]));
    expect(Array.isArray(bars?.props.children) ? bars.props.children : []).toHaveLength(5);
    defaults.forEach((name) => expect(html).toContain(name));
  });

  it('truncates long name and role and keeps all elements within card bounds', () => {
    const longName = 'Alexandra Konstantinopoulou-Rivera-Vandenberg-Fitzwilliam';
    const longRole = 'Principal Staff Distributed Systems and Cloud Infrastructure Architect';
    const rendered = tree({ name: longName, role: longRole });
    const html = renderHtml(rendered);
    const heading = elements(rendered).find((element) => element.type === 'h1');
    const roleSpan = elements(rendered).find(
      (element) => element.type === 'span' && element.props.style?.fontSize === '20px'
    );
    const bars = skillBars(rendered);

    expect(Array.from(String(heading?.props.children)).length).toBeLessThanOrEqual(40);
    expect(Array.from(String(roleSpan?.props.children)).length).toBeLessThanOrEqual(50);
    expect(heading?.props.style?.fontSize).toBe('34px');
    expect(roleSpan?.props.style?.whiteSpace).toBe('nowrap');
    expect(html).toContain('…');
    expect(html).not.toContain(longName);
    expect(html).not.toContain(longRole);
    expect(Array.isArray(bars?.props.children) ? bars.props.children : []).toHaveLength(5);
  });

  it('renders Alexandra Konstantinopoulou-Rivera in full at the stepped size', () => {
    const fullName = 'Alexandra Konstantinopoulou-Rivera';
    const rendered = tree({ name: fullName });
    const heading = elements(rendered).find((element) => element.type === 'h1');

    expect(heading?.props.children).toBe(fullName);
    expect(heading?.props.style?.fontSize).toBe('34px');
  });

  it('keeps default name size at 48px', () => {
    const rendered = tree();
    const heading = elements(rendered).find((element) => element.type === 'h1');

    expect(heading?.props.children).toBe('Jane Smith');
    expect(heading?.props.style?.fontSize).toBe('48px');
  });
});
