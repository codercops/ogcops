import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TemplatePanel } from '@/components/editor/TemplatePanel';
import bookReview from '@/templates/blog/book-review';
import type { TemplateDefinition } from '@/templates/types';

const templates: TemplateDefinition[] = [
  { ...bookReview, id: 'notes', name: 'Changelog', description: '', tags: [], category: 'product' },
  { ...bookReview, id: 'reader', name: 'Book Review', description: '', tags: ['changelog'] },
  { ...bookReview, id: 'joined', name: 'Bookreview', description: '', tags: [] },
];

function search(searchQuery: string, category: 'all' | 'blog' = 'all') {
  const html = renderToString(React.createElement(TemplatePanel, {
    templates, searchQuery, category, activeTemplateId: '',
    onTemplateSelect: () => {}, onCategoryChange: () => {}, onSearchChange: () => {},
  }));
  return {
    ids: [...html.matchAll(/src="\/api\/templates\/([^/]+)\/thumbnail\.png"/g)].map((match) => match[1]),
    input: html.match(/<input[^>]*type="search"[^>]*value="([^"]*)"/)?.[1],
  };
}

describe('template search', () => {
  it.each(['changelog', 'changelog ', ' changelog'])('matches %j while preserving input', (query) => {
    expect(search(query)).toEqual({ ids: ['notes', 'reader'], input: query });
  });

  it('shows every template for whitespace and preserves spaces within a phrase', () => {
    expect(search('  ').ids).toEqual(['notes', 'reader', 'joined']);
    expect(search(' book review ').ids).toEqual(['reader']);
  });

  it('limits padded searches to the selected category', () => {
    expect(search(' changelog ', 'blog').ids).toEqual(['reader']);
  });
});
