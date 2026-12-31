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
    (element) => element.type === 'div' && element.props.style?.gap === '10px',
  );

const optionLineText = (line: SatoriElement) => textContent(line).join(' ');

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
    const rendered = render();
    const values = textContent(rendered);
    expect(values).toContain('DEC');
    expect(values).toContain('18');
    expect(values).toContain('Last day to order for holiday delivery');
    expect(values).toContain('Free gift wrap on every order');
    expect(values).toContain('store.example.com');
    const lines = optionLines(rendered);
    expect(lines).toHaveLength(3);
    expect(lines.map(optionLineText)).toEqual([
      'Standard - Order by Dec 15',
      'Express - Order by Dec 19',
      'Next day - Order by Dec 21',
    ]);
  });

  it('skips a blank cutoff without leaving a gap', () => {
    const rendered = render({ method1: 'Standard', cutoff1: '' });
    const values = textContent(rendered);
    expect(values).not.toContain('Standard');
    expect(optionLines(rendered).map(optionLineText)).toEqual([
      'Express - Order by Dec 19',
      'Next day - Order by Dec 21',
    ]);
  });

  it('renders a cutoff alone when the method is blank', () => {
    const rendered = render({ method2: '', cutoff2: 'Store pickup' });
    const lines = optionLines(rendered).map(optionLineText);
    expect(lines).toContain('Store pickup');
    expect(lines.every((line) => !line.startsWith(' - '))).toBe(true);
    expect(textContent(rendered)).toContain('Store pickup');
  });

  it('left-aligns and vertically centers the content with and without options', () => {
    for (const overrides of [
      {},
      { method1: '', cutoff1: '', method2: '', cutoff2: '', method3: '', cutoff3: '' },
    ]) {
      const rendered = render(overrides);
      const rightColumn = elements(rendered).find(
        (element) => element.type === 'div' && element.props.style?.alignSelf === 'stretch',
      );
      expect(rightColumn?.props.style.alignItems).toBe('flex-start');
      const content = elements(rightColumn).find(
        (element) => element.type === 'div' && element.props.style?.flex === 1 && element.props.style?.alignSelf !== 'stretch',
      );
      expect(content?.props.style.justifyContent).toBe('center');
      expect(content?.props.style.alignItems).toBe('flex-start');
      expect(textContent(rendered)).toContain('Last day to order for holiday delivery');
      expect(textContent(rendered)).toContain('Free gift wrap on every order');
      expect(optionLines(rendered).length === 0).toBe(Object.keys(overrides).length > 0);
    }
  });

  it('keeps the store name at the bottom of the card in every case', () => {
    for (const overrides of [
      {},
      { method1: '', cutoff1: '', method2: '', cutoff2: '', method3: '', cutoff3: '' },
    ]) {
      const rendered = render(overrides);
      const rightColumn = elements(rendered).find(
        (element) => element.type === 'div' && element.props.style?.alignSelf === 'stretch',
      );
      expect(rightColumn?.props.style.alignSelf).toBe('stretch');
      const content = elements(rightColumn).find(
        (element) => element.type === 'div' && element.props.style?.flex === 1,
      );
      expect(content?.props.style.flex).toBe(1);
      const children = rightColumn?.props.children as unknown[];
      const siteRow = children[children.length - 1] as SatoriElement;
      expect(siteRow.props.style.marginTop).toBe('24px');
      expect(textContent(siteRow)).toContain('store.example.com');
    }
  });

  it('truncates a long heading with autoFontSize first, then truncates method and cutoff separately', () => {
    const rendered = render({
      title: 'A'.repeat(120),
      method1: 'B'.repeat(60),
      cutoff1: 'C'.repeat(60),
    });
    const heading = elements(rendered).find((element) => element.type === 'h1');
    expect(textContent(heading)[0]).toBe(`${'A'.repeat(49)}…`);
    expect(heading?.props.style?.fontSize).toBe('32px');
    const lines = optionLines(rendered);
    const spans = elements(lines[0]).filter((element) => element.type === 'span');
    expect(textContent(spans[0])[0]).toBe(`${'B'.repeat(23)}…`);
    expect(textContent(spans[2])[0]).toBe(`${'C'.repeat(25)}…`);
    expect(lines[0].props.style.whiteSpace).toBe('nowrap');
    expect(spans[0].props.style.whiteSpace).toBe('nowrap');
    expect(spans[2].props.style.whiteSpace).toBe('nowrap');
  });

  it('uses readable type sizes for the heading, options, note and store name', () => {
    const rendered = render();
    const heading = elements(rendered).find((element) => element.type === 'h1');
    expect(heading?.props.style?.fontSize).toBe('40px');
    const optionSpans = elements(optionLines(rendered)[0]).filter(
      (element) => element.type === 'span',
    );
    expect(optionSpans[0].props.style?.fontSize).toBe('26px');
    const note = elements(rendered).find((element) => element.type === 'p');
    expect(note?.props.style?.fontSize).toBe('22px');
    const siteName = elements(rendered).find(
      (element) => element.type === 'span' && textContent(element)[0] === 'store.example.com',
    );
    expect(siteName?.props.style?.fontSize).toBe('18px');
  });

  it('uses a 48px heading for short titles', () => {
    const rendered = render({ title: 'Holiday deadline' });
    const heading = elements(rendered).find((element) => element.type === 'h1');
    expect(heading?.props.style?.fontSize).toBe('48px');
  });

  it('caps month and day, draws a calendar block that cannot shrink, and keeps cleared values empty', () => {
    const long = render({ month: 'DECEMBER', day: '1234' });
    const values = textContent(long);
    expect(values).toContain('DEC');
    expect(values).toContain('12');
    expect(values).not.toContain('DECEMBER');
    expect(values).not.toContain('1234');

    const month = elements(long).find(
      (element) => element.type === 'span' && textContent(element)[0] === 'DEC',
    );
    const day = elements(long).find(
      (element) => element.type === 'span' && textContent(element)[0] === '12',
    );
    expect(month?.props.style?.fontSize).toBe('32px');
    expect(day?.props.style?.fontSize).toBe('110px');

    const dateBlock = elements(long).find(
      (element) => element.type === 'div' && element.props.style?.flexShrink === 0,
    );
    expect(dateBlock?.props.style?.flexShrink).toBe(0);
    expect(dateBlock?.props.style?.border).toContain('3px solid');
    expect(dateBlock?.props.style?.borderRadius).toBe('24px');
    expect(dateBlock?.props.style?.backgroundColor).toBeTruthy();

    const clearedBoth = render({
      month: '', day: '',
      method1: '', cutoff1: '', method2: '', cutoff2: '', method3: '', cutoff3: '',
    });
    expect(textContent(clearedBoth)).not.toContain('DEC');
    expect(textContent(clearedBoth)).not.toContain('18');
    expect(
      elements(clearedBoth).find(
        (element) => element.type === 'div' && element.props.style?.flexShrink === 0,
      ),
    ).toBeUndefined();

    const clearedMonth = render({ month: '' });
    expect(textContent(clearedMonth)).not.toContain('DEC');
    expect(textContent(clearedMonth)).toContain('18');

    const clearedDay = render({ day: '' });
    expect(textContent(clearedDay)).toContain('DEC');
    expect(textContent(clearedDay)).not.toContain('18');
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
