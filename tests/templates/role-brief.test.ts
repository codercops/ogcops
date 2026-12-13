import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import satori, { type SatoriNode } from 'satori';
import { describe, expect, it } from 'vitest';
import roleBrief from '@/templates/job/role-brief';
import { jobRoleBrief } from '@/templates/job';
import { getTemplate, getTemplatesByCategory } from '@/templates/registry';
import type { SatoriElement } from '@/templates/types';

const fonts = [
  {
    name: 'Inter',
    data: readFileSync(join(process.cwd(), 'public/fonts/Inter-Regular.woff')),
    weight: 400 as const,
    style: 'normal' as const,
  },
  {
    name: 'Inter',
    data: readFileSync(join(process.cwd(), 'public/fonts/Inter-Medium.woff')),
    weight: 500 as const,
    style: 'normal' as const,
  },
  {
    name: 'Inter',
    data: readFileSync(join(process.cwd(), 'public/fonts/Inter-SemiBold.woff')),
    weight: 600 as const,
    style: 'normal' as const,
  },
  {
    name: 'Inter',
    data: readFileSync(join(process.cwd(), 'public/fonts/Inter-Bold.woff')),
    weight: 700 as const,
    style: 'normal' as const,
  },
];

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
  roleBrief.render({ ...roleBrief.defaults, ...overrides });

async function layout(overrides: Record<string, unknown> = {}) {
  const nodes: SatoriNode[] = [];
  const unresolved: string[] = [];
  const svg = await satori(render(overrides) as any, {
    width: 1200,
    height: 630,
    fonts,
    onNodeDetected: (node) => nodes.push(node),
    loadAdditionalAsset: async (_code, segment) => {
      unresolved.push(segment);
      return '';
    },
  });
  return { svg, nodes, unresolved };
}

describe('job-role-brief', () => {
  it('is registered once in the job category and re-exported', () => {
    expect(jobRoleBrief).toBe(roleBrief);
    expect(getTemplate('job-role-brief')).toBe(roleBrief);
    expect(getTemplate('job-role-brief')?.category).toBe('job');
    expect(
      getTemplatesByCategory('job').filter(({ id }) => id === 'job-role-brief'),
    ).toHaveLength(1);
  });

  it('defines all expected fields in order with synced defaults', () => {
    expect(roleBrief.fields.map((field) => field.key)).toEqual([
      'title',
      'company',
      'location',
      'do1',
      'do2',
      'do3',
      'bring1',
      'bring2',
      'bring3',
      'siteName',
      'bgColor',
      'accentColor',
      'textColor',
    ]);
    for (const field of roleBrief.fields) {
      expect(roleBrief.defaults[field.key]).toBe(field.defaultValue);
    }
  });

  it('uses a 1200x630 root with display: flex on every div', () => {
    const tree = render();
    expect(tree.props.style).toMatchObject({
      width: '1200px',
      height: '630px',
      fontFamily: 'Inter, sans-serif',
    });
    for (const div of elements(tree).filter((el) => el.type === 'div')) {
      expect(div.props.style?.display).toBe('flex');
    }
  });

  it('renders company, location, role, both column headings, all lines, and siteName with defaults', () => {
    expect(textContent(render())).toEqual([
      'Northstar',
      'Remote, EU time zones',
      'Senior Backend Engineer',
      "What you'll do",
      'Own the billing and invoicing services',
      'Pair with design on new API endpoints',
      'Help us retire our last cron jobs',
      "What you'll bring",
      '4+ years with Go or Rust',
      'Running Postgres in production',
      'Clear written communication',
      'northstar.dev/careers',
    ]);
  });

  it('skips empty and whitespace-only lines with no gap', () => {
    const tree = render({
      do1: 'Own the billing services',
      do2: '   ',
      do3: 'Retire cron jobs',
      bring1: '',
      bring2: '  Postgres in production  ',
      bring3: ' ',
    });
    expect(textContent(tree)).toEqual([
      'Northstar',
      'Remote, EU time zones',
      'Senior Backend Engineer',
      "What you'll do",
      'Own the billing services',
      'Retire cron jobs',
      "What you'll bring",
      'Postgres in production',
      'northstar.dev/careers',
    ]);

    const listContainers = elements(tree).filter(
      (el) => el.type === 'div' && el.props.style?.flexDirection === 'column' && el.props.style?.gap === '16px',
    );
    expect(listContainers).toHaveLength(2);
    expect(listContainers[0].props.children).toHaveLength(2);
    expect(listContainers[1].props.children).toHaveLength(1);
  });

  it('drops an empty column including its heading and expands the other to full width', async () => {
    const leftOnlyTree = render({ bring1: '', bring2: '   ', bring3: '' });
    const leftOnlyText = textContent(leftOnlyTree);
    expect(leftOnlyText).toContain("What you'll do");
    expect(leftOnlyText).not.toContain("What you'll bring");

    const { nodes: leftNodes } = await layout({ bring1: '', bring2: '   ', bring3: '' });
    const fullLeftColumn = leftNodes.find((n) => n.props?.style?.flexGrow === 1 && n.props?.style?.flexBasis === 0);
    expect(fullLeftColumn?.width).toBe(1072);

    const rightOnlyTree = render({ do1: ' ', do2: '', do3: '' });
    const rightOnlyText = textContent(rightOnlyTree);
    expect(rightOnlyText).not.toContain("What you'll do");
    expect(rightOnlyText).toContain("What you'll bring");

    const { nodes: rightNodes } = await layout({ do1: ' ', do2: '', do3: '' });
    const fullRightColumn = rightNodes.find((n) => n.props?.style?.flexGrow === 1 && n.props?.style?.flexBasis === 0);
    expect(fullRightColumn?.width).toBe(1072);
  });

  it('shows only company and role (plus siteName if set) when both columns are empty, with no headings or column space', () => {
    const withoutSite = render({
      location: '',
      do1: '',
      do2: ' ',
      do3: '',
      bring1: '',
      bring2: '',
      bring3: '   ',
      siteName: '',
    });
    expect(textContent(withoutSite)).toEqual(['Northstar', 'Senior Backend Engineer']);

    const hasColumnsWrapper = elements(withoutSite).some(
      (el) => el.type === 'div' && el.props.style?.flexDirection === 'row' && el.props.style?.gap === '24px',
    );
    expect(hasColumnsWrapper).toBe(false);
  });

  it('keeps both columns the exact same width even with very long single-word lines', async () => {
    const { svg, nodes, unresolved } = await layout({
      do1: 'Supercalifragilisticexpialidocious'.repeat(3),
      do2: 'AnotherUnbrokenIdentifierWithoutAnySpacesAtAllToStretchLayout',
      do3: 'ThirdLongUnbrokenWordThatExceedsColumnWidthWithoutBreaking',
      bring1: 'Short item',
      bring2: '',
      bring3: '',
    });
    expect(svg).toMatch(/^<svg/);
    expect(unresolved).toEqual([]);

    const columnNodes = nodes.filter(
      (n) => n.props?.style?.flexGrow === 1 && n.props?.style?.flexBasis === 0,
    );
    expect(columnNodes).toHaveLength(2);
    expect(columnNodes[0].width).toBe(columnNodes[1].width);
    expect(columnNodes[0].width).toBe(524);
  }, 20000);

  it('shrinks and truncates a long role title and truncates long lines without pushing the footer off the card', async () => {
    const longRole = 'Staff Distributed Systems and Infrastructure Reliability Architect Lead Engineer';
    const longLine = 'Design, implement, monitor, and scale resilient multi-region distributed payment pipelines across global data centers';
    const overrides = {
      title: longRole,
      do1: longLine,
      do2: longLine,
      do3: longLine,
      bring1: longLine,
      bring2: longLine,
      bring3: longLine,
    };

    const tree = render(overrides);
    const h1 = elements(tree).find((el) => el.type === 'h1');
    expect(h1).toBeDefined();
    expect(h1?.props.style?.fontSize).toBe('42px');
    expect(h1?.props.style?.overflow).toBeUndefined();
    const renderedTitle = textContent(h1)[0];
    expect(renderedTitle.length).toBeLessThanOrEqual(64);
    expect(renderedTitle).toMatch(/…$/);

    const col = elements(tree).find(
      (el) => el.type === 'div' && el.props.style?.flexGrow === 1 && el.props.style?.flexBasis === 0,
    );
    expect(col?.props.style?.overflow).toBe('hidden');

    const { svg, nodes } = await layout(overrides);
    expect(svg).toMatch(/^<svg/);
    const renderedLine = textContent(col).find((t) => t.startsWith('Design,'));
    expect(renderedLine).toBeDefined();
    expect(renderedLine!.length).toBeLessThanOrEqual(52);
    expect(renderedLine).toMatch(/…$/);

    const footerNode = nodes.find(
      (n) => n.textContent === 'northstar.dev/careers' || n.props?.children === 'northstar.dev/careers',
    );
    expect(footerNode).toBeDefined();
    expect(footerNode!.top + footerNode!.height).toBeLessThanOrEqual(630);
  }, 20000);

  it('hides the location pill when location is blank', () => {
    const tree = render({ location: '   ' });
    const content = textContent(tree);
    expect(content).not.toContain('Remote, EU time zones');
    const pill = elements(tree).find(
      (el) => el.type === 'div' && el.props.style?.borderRadius === '999px',
    );
    expect(pill).toBeUndefined();
  });

  it('darkens accent ink and borders on a light background without using raw accentColor text', async () => {
    const tree = render({
      bgColor: '#ffffff',
      textColor: '#111111',
      accentColor: '#fde047',
    });
    const serialized = JSON.stringify(tree);
    expect(serialized).not.toContain('#fde047');
    expect(serialized).toContain('#8b7b27');

    const { svg } = await layout({
      bgColor: '#ffffff',
      textColor: '#111111',
      accentColor: '#fde047',
    });
    expect(svg).toMatch(/^<svg/);
  }, 20000);
});
