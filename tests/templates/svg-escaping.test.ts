import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import satori from 'satori';
import { getTemplate } from '@/templates/registry';

// Colors come from the image URL as they are, so satori has to escape them.
const fonts = [
  {
    name: 'Inter',
    weight: 400 as const,
    style: 'normal' as const,
    data: readFileSync(join(process.cwd(), 'public/fonts/Inter-Regular.woff')),
  },
];

describe('SVG output', () => {
  it.each(['bgColor', 'textColor', 'accentColor'])('escapes markup in %s', async (key) => {
    const template = getTemplate('blog-minimal-dark')!;
    const element = template.render({ ...template.defaults, author: 'Sam', [key]: '#fff"/><marker123 a="' });
    let svg = '';
    try {
      svg = await satori(element as any, { width: 1200, height: 630, fonts });
    } catch {
      // Refusing the value is fine too.
    }
    expect(svg).not.toContain('<marker123');
  });
});
