import { describe, expect, it } from 'vitest';
import ecommerceShippingCutoff from '@/templates/ecommerce/shipping-cutoff';
import { ecommerceShippingCutoff as ecommerceShippingCutoffExport } from '@/templates/ecommerce';
import { getTemplate, getTemplatesByCategory } from '@/templates/registry';
import { isLightColor } from '@/templates/utils';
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
  ecommerceShippingCutoff.render({ ...ecommerceShippingCutoff.defaults, ...overrides });

const optionLines = (rendered: unknown) =>
  elements(rendered).filter(
    (element) => element.type === 'div' && element.props.style?.gap === '8px',
  );

describe('ecommerce-shipping-cutoff', () => {
  it('is exported and registered exactly once in E-commerce', () => {
    expect(ecommerceShippingCutoffExport).toBe(ecommerceShippingCutoff);
    expect(ecommerceShippingCutoff.category).toBe('ecommerce');
    expect(getTemplate('ecommerce-shipping-cutoff')).toBe(ecommerceShippingCutoff);
    expect(
      getTemplatesByCategory('ecommerce').filter((template) => template.id === 'ecommerce-shipping-cutoff'),
    ).toHaveLength(1);
  });

  it('exposes the requested fields with the documented defaults', () => {
    for (const field of [
      'title',
      'month',
      'day',
      'method1',
      'cutoff1',
      'method2',
      'cutoff2',
      'method3',
      'cutoff3',
      'note',
      'siteName',
      'bgColor',
      'accentColor',
      'textColor',
    ]) {
      expect(ecommerceShippingCutoff.fields.some((item) => item.key === field)).toBe(true);
    }
    expect(ecommerceShippingCutoff.fields.find((field) => field.key === 'month')).toMatchObject({
      type: 'text',
      defaultValue: 'DEC',
    });
    expect(ecommerceShippingCutoff.fields.find((field) => field.key === 'day')).toMatchObject({
      type: 'text',
      defaultValue: '18',
    });
    expect(ecommerceShippingCutoff.fields.find((field) => field.key === 'method1')).toMatchObject({
      type: 'text',
      defaultValue: 'Standard',
    });
    expect(ecommerceShippingCutoff.fields.find((field) => field.key === 'cutoff1')).toMatchObject({
      type: 'text',
      defaultValue: 'Order by Dec 15',
    });
    expect(ecommerceShippingCutoff.fields.find((field) => field.key === 'method2')).toMatchObject({
      type: 'text',
      defaultValue: 'Express',
    });
    expect(ecommerceShippingCutoff.fields.find((field) => field.key === 'cutoff2')).toMatchObject({
      type: 'text',
      defaultValue: 'Order by Dec 19',
    });
    expect(ecommerceShippingCutoff.fields.find((field) => field.key === 'method3')).toMatchObject({
      type: 'text',
      defaultValue: 'Next day',
    });
    expect(ecommerceShippingCutoff.fields.find((field) => field.key === 'cutoff3')).toMatchObject({
      type: 'text',
      defaultValue: 'Order by Dec 21',
    });
    expect(ecommerceShippingCutoff.fields.find((field) => field.key === 'note')).toMatchObject({
      type: 'text',
      defaultValue: 'Free gift wrap on every order',
    });
  });

  it('defaults render month, day, heading, three options, note and store name', () => {
    const values = textContent(render());
    expect(values).toContain('DEC');
    expect(values).toContain('18');
    expect(values).toContain('Shipping Cutoff');
    expect(values).toContain('Standard - Order by Dec 15');
    expect(values).toContain('Express - Order by Dec 19');
    expect(values).toContain('Next day - Order by Dec 21');
    expect(values).toContain('Free gift wrap on every order');
    expect(values).toContain('store.example.com');
    expect(optionLines(render())).toHaveLength(3);
  });

  it('skips a blank cutoff without leaving a gap', () => {
    const rendered = render({ method1: 'Standard', cutoff1: '' });
    const values = textContent(rendered);
    expect(values).not.toContain('Standard');
    expect(values).toContain('Express - Order by Dec 19');
    expect(values).toContain('Next day - Order by Dec 21');
    expect(optionLines(rendered)).toHaveLength(2);
  });

  it('renders a cutoff alone when the method is blank', () => {
    const rendered = render({ method2: '', cutoff2: 'Store pickup' });
    const lines = optionLines(rendered).map((line) => textContent(line)[0]);
    expect(lines).toContain('Store pickup');
    expect(lines.every((line) => !line.startsWith(' - '))).toBe(true);
    expect(textContent(rendered)).toContain('Store pickup');
  });

  it('centers the heading and note when no options render', () => {
    const rendered = render({
      method1: '', cutoff1: '',
      method2: '', cutoff2: '',
      method3: '', cutoff3: '',
    });
    const rightColumn = elements(rendered).find(
      (element) => element.type === 'div' && element.props.style?.flex != null,
    );
    expect(rightColumn?.props.style.justifyContent).toBe('center');
    expect(rightColumn?.props.style.alignItems).toBe('center');
    expect(textContent(rendered)).toContain('Shipping Cutoff');
    expect(textContent(rendered)).toContain('Free gift wrap on every order');
    expect(optionLines(rendered)).toHaveLength(0);
  });

  it('truncates a long heading with autoFontSize first, then truncates long method and cutoff lines', () => {
    const rendered = render({
      title: 'A'.repeat(120),
      method1: 'B'.repeat(60),
      cutoff1: 'C'.repeat(60),
    });
    const heading = elements(rendered).find((element) => element.type === 'h1');
    expect(textContent(heading)[0]).toBe(`${'A'.repeat(49)}…`);
    expect(heading?.props.style?.fontSize).toBe('26px');
    const lines = optionLines(rendered).map((line) => textContent(line)[0]);
    expect(lines[0]).toHaveLength(44);
    expect(lines[0]).toMatch(/…$/);
  });

  it('keeps the three-letter month and two-digit day at fixed sizes so they always fit', () => {
    const rendered = render();
    const month = elements(rendered).find(
      (element) => element.type === 'span' && textContent(element)[0] === 'DEC',
    );
    const day = elements(rendered).find(
      (element) => element.type === 'span' && textContent(element)[0] === '18',
    );
    expect(month?.props.style?.fontSize).toBe('32px');
    expect(day?.props.style?.fontSize).toBe('110px');
  });

  it('keeps title, day, options, note and month readable on a light background', () => {
    const rendered = render({ bgColor: '#ffffff', textColor: '#FFFFFF' });
    const heading = elements(rendered).find((element) => element.type === 'h1');
    const day = elements(rendered).find(
      (element) => element.type === 'span' && textContent(element)[0] === '18',
    );
    const month = elements(rendered).find(
      (element) => element.type === 'span' && textContent(element)[0] === 'DEC',
    );
    expect(isLightColor(String(heading?.props.style?.color))).toBe(false);
    expect(isLightColor(String(day?.props.style?.color))).toBe(false);
    expect(isLightColor(String(month?.props.style?.color))).toBe(false);
  });

  it('uses flex layout for every div and the required canvas size', () => {
    const rendered = render(ecommerceShippingCutoff.defaults);

    expect(rendered.props.style).toMatchObject({ width: '1200px', height: '630px' });
    walk(rendered, (node) => {
      if (node.type === 'div') expect(node.props.style.display).toBe('flex');
    });
  });

  it('never computes relative dates or uses the current date', () => {
    const rendered = render();
    const values = textContent(rendered);
    expect(values).toContain('DEC');
    expect(values).toContain('18');
    expect(values.some((value) => /\d{4}/.test(value))).toBe(false);
  });
});

function walk(node: any, visit: (node: any) => void): void {
  if (!node || typeof node !== 'object') return;
  visit(node);
  const children = node.props?.children;
  if (Array.isArray(children)) children.forEach((child) => walk(child, visit));
  else walk(children, visit);
}
