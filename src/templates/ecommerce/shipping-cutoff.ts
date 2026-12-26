import type { TemplateDefinition } from '../types';
import {
  autoFontSize,
  commonFields,
  isLightColor,
  mixColors,
  truncate,
} from '../utils';

const template: TemplateDefinition = {
  id: 'ecommerce-shipping-cutoff',
  name: 'Shipping Cutoff',
  category: 'ecommerce',
  description: 'Shipping deadline calendar with up to three delivery methods and a store note',
  tags: ['ecommerce', 'shipping', 'cutoff', 'deadline', 'delivery', 'store'],
  fields: [
    commonFields.title,
    {
      key: 'month',
      label: 'Month',
      type: 'text' as const,
      defaultValue: 'DEC',
      placeholder: 'DEC',
      group: 'Content' as const,
    },
    {
      key: 'day',
      label: 'Day',
      type: 'text' as const,
      defaultValue: '18',
      placeholder: '18',
      group: 'Content' as const,
    },
    {
      key: 'method1',
      label: 'Method 1',
      type: 'text' as const,
      defaultValue: 'Standard',
      placeholder: 'Standard',
      group: 'Content' as const,
    },
    {
      key: 'cutoff1',
      label: 'Cutoff 1',
      type: 'text' as const,
      defaultValue: 'Order by Dec 15',
      placeholder: 'Order by Dec 15',
      group: 'Content' as const,
    },
    {
      key: 'method2',
      label: 'Method 2',
      type: 'text' as const,
      defaultValue: 'Express',
      placeholder: 'Express',
      group: 'Content' as const,
    },
    {
      key: 'cutoff2',
      label: 'Cutoff 2',
      type: 'text' as const,
      defaultValue: 'Order by Dec 19',
      placeholder: 'Order by Dec 19',
      group: 'Content' as const,
    },
    {
      key: 'method3',
      label: 'Method 3',
      type: 'text' as const,
      defaultValue: 'Next day',
      placeholder: 'Next day',
      group: 'Content' as const,
    },
    {
      key: 'cutoff3',
      label: 'Cutoff 3',
      type: 'text' as const,
      defaultValue: 'Order by Dec 21',
      placeholder: 'Order by Dec 21',
      group: 'Content' as const,
    },
    {
      key: 'note',
      label: 'Note',
      type: 'text' as const,
      defaultValue: 'Free gift wrap on every order',
      placeholder: 'Free gift wrap on every order',
      group: 'Content' as const,
    },
    commonFields.siteName,
    commonFields.bgColor,
    commonFields.accentColor,
    commonFields.textColor,
  ],
  defaults: {
    title: 'Shipping Cutoff',
    month: 'DEC',
    day: '18',
    method1: 'Standard',
    cutoff1: 'Order by Dec 15',
    method2: 'Express',
    cutoff2: 'Order by Dec 19',
    method3: 'Next day',
    cutoff3: 'Order by Dec 21',
    note: 'Free gift wrap on every order',
    siteName: 'store.example.com',
    bgColor: '#0a0a0a',
    accentColor: '#E07A5F',
    textColor: '#FFFFFF',
  },
  render: (params) => {
    const rawTitle = String(params.title ?? '').trim();
    const titleSize = autoFontSize(rawTitle, [
      { maxLen: 24, size: 40 },
      { maxLen: 38, size: 32 },
      { maxLen: 50, size: 26 },
    ]);
    const title = truncate(rawTitle || 'Shipping Cutoff', 50);

    const month = String(params.month ?? 'DEC').trim().toUpperCase() || 'DEC';
    const day = String(params.day ?? '18').trim() || '18';

    const options: string[] = [];
    for (const index of [1, 2, 3]) {
      const method = String(params[`method${index}`] ?? '').trim();
      const cutoff = String(params[`cutoff${index}`] ?? '').trim();
      if (cutoff === '') continue;
      options.push(method ? `${method} - ${cutoff}` : cutoff);
    }

    const note = truncate(String(params.note ?? '').trim(), 90);
    const siteName = truncate(String(params.siteName ?? '').trim(), 24);

    const bgColor = String(params.bgColor ?? '#0a0a0a');
    const accentColor = String(params.accentColor ?? '#E07A5F');
    const textColor = String(params.textColor ?? '#FFFFFF');

    const lightBg = isLightColor(bgColor);
    const foreground = lightBg && isLightColor(textColor) ? '#111111' : textColor;
    const accentInk = lightBg ? mixColors(accentColor, '#000000', 0.45) : accentColor;

    const hasOptions = options.length > 0;

    return {
      type: 'div',
      props: {
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '1200px',
          height: '630px',
          boxSizing: 'border-box',
          padding: '56px 64px',
          backgroundColor: bgColor,
          fontFamily: 'Inter, sans-serif',
          gap: '48px',
        },
        children: [
          // Left: calendar date block, month above and large day below.
          {
            type: 'div',
            props: {
              style: {
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                minWidth: 0,
              },
              children: [
                {
                  type: 'span',
                  props: {
                    style: {
                      fontSize: '32px',
                      fontWeight: 800,
                      color: accentInk,
                      letterSpacing: '0.1em',
                      textTransform: 'uppercase' as const,
                      lineHeight: 1.2,
                    },
                    children: month,
                  },
                },
                {
                  type: 'span',
                  props: {
                    style: {
                      fontSize: '110px',
                      fontWeight: 900,
                      color: foreground,
                      lineHeight: 1,
                    },
                    children: day,
                  },
                },
              ],
            },
          },
          // Right: heading, shipping option lines, optional note, store name.
          {
            type: 'div',
            props: {
              style: {
                display: 'flex',
                flexDirection: 'column',
                flex: 1,
                minWidth: 0,
                justifyContent: hasOptions ? 'flex-start' : 'center',
                alignItems: hasOptions ? 'flex-start' : 'center',
              },
              children: [
                {
                  type: 'h1',
                  props: {
                    style: {
                      fontSize: `${titleSize}px`,
                      fontWeight: 700,
                      color: foreground,
                      lineHeight: 1.2,
                      margin: '0 0 16px 0',
                      letterSpacing: '-0.02em',
                      minWidth: 0,
                    },
                    children: title,
                  },
                },
                ...options.map((line) => ({
                  type: 'div',
                  props: {
                    style: {
                      display: 'flex',
                      gap: '8px',
                      alignItems: 'center',
                      marginBottom: '10px',
                      minWidth: 0,
                    },
                    children: {
                      type: 'span',
                      props: {
                        style: {
                          fontSize: '20px',
                          color: foreground,
                          lineHeight: 1.4,
                          minWidth: 0,
                        },
                        children: truncate(line, 44),
                      },
                    },
                  },
                })),
                ...(note
                  ? [
                      {
                        type: 'p',
                        props: {
                          style: {
                            fontSize: '18px',
                            color: `${foreground}CC`,
                            lineHeight: 1.5,
                            margin: '18px 0 0 0',
                            minWidth: 0,
                          },
                          children: note,
                        },
                      },
                    ]
                  : []),
                ...(siteName
                  ? [
                      {
                        type: 'div',
                        props: {
                          style: {
                            display: 'flex',
                            marginTop: hasOptions ? 'auto' : 0,
                            minWidth: 0,
                          },
                          children: {
                            type: 'span',
                            props: {
                              style: {
                                fontSize: '15px',
                                color: `${foreground}99`,
                                fontWeight: 600,
                                letterSpacing: '0.08em',
                                textTransform: 'uppercase' as const,
                                minWidth: 0,
                              },
                              children: siteName,
                            },
                          },
                        },
                      },
                    ]
                  : []),
              ],
            },
          },
        ],
      },
    };
  },
};

export default template;
