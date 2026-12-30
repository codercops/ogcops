import { describe, expect, it } from 'vitest';
import dashboardPreview from '@/templates/saas/dashboard-preview';
import type { SatoriElement } from '@/templates/types';

function textContent(node: unknown): string[] {
  if (typeof node === 'string') return [node];
  if (Array.isArray(node)) return node.flatMap(textContent);
  if (node && typeof node === 'object' && 'props' in node) {
    return textContent((node as SatoriElement).props.children);
  }
  return [];
}

function render(overrides: Record<string, string> = {}) {
  return dashboardPreview.render({ ...dashboardPreview.defaults, ...overrides }) as SatoriElement;
}

// The cards row is the only element whose children are all flex: 1 cards.
function cardRow(root: SatoriElement): SatoriElement | undefined {
  const children = root.props.children as SatoriElement[];
  return children.find(
    (child) =>
      Array.isArray(child.props.children) &&
      child.props.children.length > 0 &&
      child.props.children.every((card: SatoriElement) => card?.props?.style?.flex === 1 && card.props.style.padding),
  );
}

describe('saas-dashboard-preview', () => {
  it('shows all three metrics by default', () => {
    expect(cardRow(render())!.props.children).toHaveLength(3);
    expect(textContent(render())).toEqual(expect.arrayContaining(['$48.2K', '+24%', '12.4K']));
  });

  it('leaves out a cleared metric instead of bringing back its sample value', () => {
    const root = render({ metric3Label: '', metric3Value: '' });
    const shown = textContent(root);

    expect(cardRow(root)!.props.children).toHaveLength(2);
    expect(shown).not.toContain('12.4K');
    expect(shown).not.toContain('Users');
  });

  it('removes the whole row when every metric is cleared', () => {
    const root = render({ metric1Value: '', metric2Value: '', metric3Value: '' });

    expect(cardRow(root)).toBeUndefined();
    expect(textContent(root)).not.toContain('$48.2K');
  });

  it('shows a value on its own when its label is cleared', () => {
    const shown = textContent(render({ metric1Label: '' }));

    expect(shown).toContain('$48.2K');
    expect(shown).not.toContain('Revenue');
  });
});
