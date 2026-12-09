import { describe, it, expect } from 'vitest';
import starsBanner from '@/templates/github/stars-banner';

describe('github-stars-banner', () => {
  it('hides the growth pill when growth is cleared', () => {
    const element = starsBanner.render({ ...starsBanner.defaults, starCount: '312', growth: '' });
    const serialized = JSON.stringify(element);

    expect(serialized).toContain('312');
    expect(serialized).not.toContain('+2.4k this month');
    expect(serialized).not.toContain('#238636');
  });

  it('renders the growth pill when growth is provided', () => {
    const element = starsBanner.render({ ...starsBanner.defaults });
    const serialized = JSON.stringify(element);

    expect(serialized).toContain('+2.4k this month');
    expect(serialized).toContain('#238636');
  });
});
