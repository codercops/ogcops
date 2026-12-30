import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import twitterStyle from '@/templates/quote/twitter-style';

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

function render(overrides: Record<string, unknown> = {}): string {
  return renderToString(toReactNode(twitterStyle.render({ ...twitterStyle.defaults, ...overrides })));
}

describe('quote-twitter-style', () => {
  it('keeps the name and avatar when the handle is cleared', () => {
    const html = render({ author: 'Priya', handle: '' });

    expect(html).toContain('Priya');
    expect(html).toContain('>P</span>');
    expect(html).not.toContain('@developer');
  });

  it('shows only the handle when the author is cleared', () => {
    const html = render({ author: '', handle: '@writer' });

    expect(html).toContain('@writer');
    expect(html).not.toContain('Developer');
    expect(html).not.toContain('border-radius:50%');
  });

  it('omits the author row when both author and handle are cleared', () => {
    const html = render({
      author: '',
      handle: '',
      quote: 'Tweet survives',
      likes: '31',
      retweets: '7',
    });

    expect(html).not.toContain('@developer');
    expect(html).not.toContain('margin-bottom:24px');
    expect(html).toContain('Tweet survives');
    expect(html).toContain('31');
    expect(html).toContain('Likes');
    expect(html).toContain('7');
    expect(html).toContain('Retweets');
  });

  it('treats whitespace-only author and handle values as empty', () => {
    const blankAuthor = render({ author: ' \t ', handle: '@writer' });
    const blankHandle = render({ author: 'Priya', handle: ' \n ' });

    expect(blankAuthor).toContain('@writer');
    expect(blankAuthor).not.toContain('Developer');
    expect(blankAuthor).not.toContain('border-radius:50%');
    expect(blankHandle).toContain('Priya');
    expect(blankHandle).toContain('>P</span>');
    expect(blankHandle).not.toContain('@developer');
  });

  it('keeps the original default author row and engagement output', () => {
    const html = render();

    expect(html).toContain('Thomas Fuchs');
    expect(html).toContain('@thomasfuchs');
    expect(html).toContain('>T</span>');
    expect(html).toContain('margin-bottom:24px');
    expect(html).toContain('2,847');
    expect(html).toContain('412');
  });
});
