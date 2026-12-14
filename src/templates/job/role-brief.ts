import type { SatoriElement, TemplateDefinition } from '../types';
import { autoFontSize, commonFields, isLightColor, mixColors, truncate } from '../utils';

const template: TemplateDefinition = {
  id: 'job-role-brief',
  name: 'Role Brief',
  category: 'job',
  description: 'A hiring card summing up one role in two short lists for what you will do and what you will bring.',
  tags: ['job', 'hiring', 'role', 'careers', 'brief'],
  fields: [
    { ...commonFields.title, defaultValue: 'Senior Backend Engineer' },
    { key: 'company', label: 'Company', type: 'text', defaultValue: 'Northstar', placeholder: 'Company name', group: 'Content' },
    { key: 'location', label: 'Location', type: 'text', defaultValue: 'Remote, EU time zones', placeholder: 'e.g. Remote, EU time zones', group: 'Content' },
    { key: 'do1', label: "What you'll do 1", type: 'text', defaultValue: 'Own the billing and invoicing services', placeholder: 'A key responsibility', group: 'Content' },
    { key: 'do2', label: "What you'll do 2", type: 'text', defaultValue: 'Pair with design on new API endpoints', placeholder: 'A key responsibility', group: 'Content' },
    { key: 'do3', label: "What you'll do 3", type: 'text', defaultValue: 'Help us retire our last cron jobs', placeholder: 'A key responsibility', group: 'Content' },
    { key: 'bring1', label: "What you'll bring 1", type: 'text', defaultValue: '4+ years with Go or Rust', placeholder: 'A key requirement', group: 'Content' },
    { key: 'bring2', label: "What you'll bring 2", type: 'text', defaultValue: 'Running Postgres in production', placeholder: 'A key requirement', group: 'Content' },
    { key: 'bring3', label: "What you'll bring 3", type: 'text', defaultValue: 'Clear written communication', placeholder: 'A key requirement', group: 'Content' },
    { ...commonFields.siteName, defaultValue: 'northstar.dev/careers' },
    commonFields.bgColor,
    commonFields.accentColor,
    commonFields.textColor,
  ],
  defaults: {
    title: 'Senior Backend Engineer',
    company: 'Northstar',
    location: 'Remote, EU time zones',
    do1: 'Own the billing and invoicing services',
    do2: 'Pair with design on new API endpoints',
    do3: 'Help us retire our last cron jobs',
    bring1: '4+ years with Go or Rust',
    bring2: 'Running Postgres in production',
    bring3: 'Clear written communication',
    siteName: 'northstar.dev/careers',
    bgColor: '#0a0a0a',
    accentColor: '#E07A5F',
    textColor: '#FFFFFF',
  },
  render: (params) => {
    const rawTitle = String(params.title ?? '').trim() || 'Senior Backend Engineer';
    const titleSize = autoFontSize(rawTitle, [
      { maxLen: 26, size: 62 },
      { maxLen: 44, size: 52 },
      { maxLen: 64, size: 42 },
    ]);
    const title = truncate(rawTitle, 64);

    const company = truncate(String(params.company ?? '').trim(), 40);
    const location = truncate(String(params.location ?? '').trim(), 36);
    const doItems = [params.do1, params.do2, params.do3]
      .map((item) => truncate(String(item ?? '').trim(), 52))
      .filter(Boolean);
    const bringItems = [params.bring1, params.bring2, params.bring3]
      .map((item) => truncate(String(item ?? '').trim(), 52))
      .filter(Boolean);
    const siteName = truncate(String(params.siteName ?? '').trim(), 48);

    const bgColor = String(params.bgColor ?? '').trim() || '#0a0a0a';
    const accentColor = String(params.accentColor ?? '').trim() || '#E07A5F';
    const textColor = String(params.textColor ?? '').trim() || '#FFFFFF';

    const lightBg = isLightColor(bgColor);
    const accentInk = lightBg ? mixColors(accentColor, '#000000', 0.45) : accentColor;
    const mainText = lightBg && isLightColor(textColor) ? '#111111' : textColor;
    const mutedText = mixColors(bgColor, mainText, 0.62);
    const cardBg = mixColors(bgColor, mainText, lightBg ? 0.04 : 0.06);
    const cardBorder = mixColors(bgColor, mainText, lightBg ? 0.14 : 0.16);
    const pillBg = mixColors(bgColor, accentInk, lightBg ? 0.1 : 0.14);
    const pillBorder = mixColors(bgColor, accentInk, lightBg ? 0.3 : 0.35);

    const renderColumn = (heading: string, items: string[]): SatoriElement => ({
      type: 'div',
      props: {
        style: {
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          flexGrow: 1,
          flexBasis: 0,
          minWidth: 0,
          overflow: 'hidden',
          padding: '28px 28px',
          borderRadius: '16px',
          border: `1px solid ${cardBorder}`,
          backgroundColor: cardBg,
        },
        children: [
          {
            type: 'span',
            props: {
              style: {
                fontSize: '18px',
                fontWeight: 700,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: accentInk,
                marginBottom: '18px',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              },
              children: heading,
            },
          },
          {
            type: 'div',
            props: {
              style: {
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              },
              children: items.map((item) => ({
                type: 'div',
                props: {
                  style: {
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    gap: '14px',
                    minWidth: 0,
                    maxHeight: '62px',
                    overflow: 'hidden',
                  },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: {
                          display: 'flex',
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          backgroundColor: accentInk,
                          flexShrink: 0,
                          marginTop: '11px',
                        },
                        children: [],
                      },
                    },
                    {
                      type: 'span',
                      props: {
                        style: {
                          flex: 1,
                          minWidth: 0,
                          fontSize: '23px',
                          fontWeight: 500,
                          lineHeight: 1.3,
                          color: mainText,
                          overflowWrap: 'break-word',
                          ...(/\S{20}/.test(item) ? { wordBreak: 'break-all' as const } : {}),
                        },
                        children: item,
                      },
                    },
                  ],
                },
              })),
            },
          },
        ],
      },
    });

    const columns: SatoriElement[] = [
      ...(doItems.length ? [renderColumn("What you'll do", doItems)] : []),
      ...(bringItems.length ? [renderColumn("What you'll bring", bringItems)] : []),
    ];

    return {
      type: 'div',
      props: {
        style: {
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          width: '1200px',
          height: '630px',
          boxSizing: 'border-box',
          padding: '36px 64px',
          backgroundColor: bgColor,
          fontFamily: 'Inter, sans-serif',
          overflow: 'hidden',
        },
        children: [
          ...(company || location
            ? [
                {
                  type: 'div',
                  props: {
                    style: {
                      display: 'flex',
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: '16px',
                      width: '100%',
                      flexShrink: 0,
                      marginBottom: '16px',
                      overflow: 'hidden',
                    },
                    children: [
                      ...(company
                        ? [
                            {
                              type: 'span',
                              props: {
                                style: {
                                  fontSize: '20px',
                                  fontWeight: 700,
                                  color: accentInk,
                                  letterSpacing: '0.02em',
                                  minWidth: 0,
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                },
                                children: company,
                              },
                            },
                          ]
                        : []),
                      ...(location
                        ? [
                            {
                              type: 'div',
                              props: {
                                style: {
                                  display: 'flex',
                                  alignItems: 'center',
                                  flexShrink: 0,
                                  maxWidth: '460px',
                                  padding: '6px 14px',
                                  borderRadius: '999px',
                                  border: `1px solid ${pillBorder}`,
                                  backgroundColor: pillBg,
                                  overflow: 'hidden',
                                },
                                children: {
                                  type: 'span',
                                  props: {
                                    style: {
                                      fontSize: '15px',
                                      fontWeight: 600,
                                      color: accentInk,
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                    },
                                    children: location,
                                  },
                                },
                              },
                            },
                          ]
                        : []),
                    ],
                  },
                },
              ]
            : []),
          {
            type: 'h1',
            props: {
              style: {
                margin: 0,
                maxWidth: '100%',
                flexShrink: 0,
                fontSize: `${titleSize}px`,
                fontWeight: 700,
                lineHeight: 1.15,
                color: mainText,
                overflowWrap: 'break-word',
                ...(/\S{28}/.test(title) ? { wordBreak: 'break-all' as const } : {}),
              },
              children: title,
            },
          },
          ...(columns.length
            ? [
                {
                  type: 'div',
                  props: {
                    style: {
                      display: 'flex',
                      flexDirection: 'row',
                      alignItems: 'stretch',
                      gap: '24px',
                      width: '100%',
                      marginTop: '28px',
                      minHeight: 0,
                      overflow: 'hidden',
                    },
                    children: columns,
                  },
                },
              ]
            : []),
          ...(siteName
            ? [
                {
                  type: 'span',
                  props: {
                    style: {
                      marginTop: columns.length ? '26px' : '28px',
                      flexShrink: 0,
                      fontSize: '18px',
                      fontWeight: 500,
                      color: mutedText,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    },
                    children: siteName,
                  },
                },
              ]
            : []),
        ],
      },
    };
  },
};

export default template;
