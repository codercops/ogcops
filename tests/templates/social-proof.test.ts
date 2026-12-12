import { describe, expect, it } from 'vitest';
import template from '@/templates/saas/social-proof';
import type { SatoriElement } from '@/templates/types';

function textContent(node: unknown): string[] {
  if (typeof node === 'string') return [node];
  if (Array.isArray(node)) return node.flatMap(textContent);
  if (node && typeof node === 'object' && 'props' in node) {
    return textContent((node as SatoriElement).props.children);
  }
  return [];
}

function elements(node: unknown): SatoriElement[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (node && typeof node === 'object' && 'props' in node) {
    const element = node as SatoriElement;
    return [element, ...elements(element.props.children)];
  }
  return [];
}

const text = (params: Record<string, string>) => textContent(template.render({ ...template.defaults, ...params }));
const tree = (params: Record<string, string> = {}) => template.render({ ...template.defaults, ...params });

describe('saas-social-proof', () => {
  it('renders the same default content and trust spacing', () => {
    expect(text({})).toEqual([
      'Used by the Best Teams',
      'Join thousands of companies building better products.',
      'Trusted by 10,000+ teams worldwide',
      'Stripe',
      'Vercel',
      'Linear',
      'Notion',
      'Figma',
    ]);

    const all = elements(tree());
    expect(all.find((element) => element.props?.children === 'Trusted by 10,000+ teams worldwide')?.props.style?.marginBottom)
      .toBe('20px');
  });

  it('leaves out a cleared company', () => {
    const shown = text({ company1: 'Acme', company2: 'Orbit', company3: '', company4: '', company5: '' });

    expect(shown).toContain('Acme');
    expect(shown).toContain('Orbit');
    expect(shown).not.toContain('Linear');
    expect(shown).not.toContain('Figma');
  });

  it('leaves company names on their own when Trust Text is cleared', () => {
    const shown = text({ trustText: '' });

    expect(shown).not.toContain('Trusted by 10,000+ teams worldwide');
    expect(shown).toEqual(expect.arrayContaining(['Stripe', 'Vercel', 'Linear', 'Notion', 'Figma']));
    expect(
      elements(tree({ trustText: '' })).some((element) => element.props?.style?.marginBottom === '20px')
    ).toBe(false);
  });

  it('omits the trust line and company row when all are cleared', () => {
    const params = {
      title: 'Service title',
      description: 'Service description',
      siteName: 'example.com',
      trustText: '',
      company1: '',
      company2: '',
      company3: '',
      company4: '',
      company5: '',
    };
    const all = elements(tree(params));

    expect(text(params)).toEqual(['Service title', 'example.com', 'Service description']);
    expect(all.some((element) => element.props?.style?.gap === '16px')).toBe(false);
    expect(
      all.some(
        (element) =>
          element.props?.style?.width === '60px' &&
          element.props.style.height === '3px' &&
          element.props.style.background === '#6366f1'
      )
    ).toBe(true);
  });

  it('treats whitespace-only trust text and company names as empty', () => {
    const params = {
      trustText: '   ',
      company1: ' ',
      company2: '\t',
      company3: '\n',
      company4: '',
      company5: '',
    };
    const all = elements(tree(params));

    expect(text(params)).not.toContain('   ');
    expect(all.some((element) => element.props?.style?.marginBottom === '20px')).toBe(false);
    expect(all.some((element) => element.props?.style?.gap === '16px')).toBe(false);
  });
});
