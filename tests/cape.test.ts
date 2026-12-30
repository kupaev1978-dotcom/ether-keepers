import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { paintCape, paintIslandPreview } from '../src/render/cape';

let menuMarkup = '';
let menuChildren: unknown[] = [];
const menuArt = {
  get childNodes() {
    return menuChildren;
  },
  set innerHTML(markup: string) {
    menuMarkup = markup;
    menuChildren = [{}];
  },
} as unknown as SVGSVGElement;

beforeEach(() => {
  menuMarkup = '';
  menuChildren = [];
  vi.stubGlobal('document', { querySelector: () => menuArt });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Emerald Cape SVG scene', () => {
  it('keeps six separate buildings locked at the start and restored at the end', () => {
    paintCape(0, -1, false, false, 0);
    expect(menuMarkup.match(/class="cape-building is-locked"/g)).toHaveLength(6);

    paintCape(6, -1, false, false, 0);
    expect(menuMarkup.match(/class="cape-building is-built"/g)).toHaveLength(6);
    expect(menuMarkup).toContain('data-building="5"');
    expect(menuMarkup.match(/class="cape-site-shadow"/g)).toHaveLength(6);
    expect(menuMarkup.match(/class="cape-site-blend"/g)).toHaveLength(6);
  });

  it('marks exactly the newly restored building for the transition animation', () => {
    paintCape(3, 2, false, false, 0);
    expect(menuMarkup.match(/class="cape-building [^"]*is-fresh"/g)).toHaveLength(1);
    expect(menuMarkup).toContain('class="cape-building is-built" data-building="0"');
    expect(menuMarkup).toContain('class="cape-building is-built is-fresh" data-building="2"');
    expect(menuMarkup).toContain('<g class="b-ruined">');
    expect(menuMarkup).toContain('<g class="b-restored">');
    expect(menuMarkup).toContain('class="cape-fresh-burst"');
    expect(menuMarkup.match(/class="cape-moss-growth"/g)).toHaveLength(1);
    expect(menuMarkup).toContain('class="cape-burst-rays"');
    expect(menuMarkup).toContain('class="cape-flash-core"');
  });

  it('uses isolated prefixed IDs when the menu and restoration preview coexist', () => {
    paintCape(2, -1, false, false, 0);
    const menuIds = [...menuMarkup.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]!);
    const preview = { innerHTML: '' } as HTMLElement;
    paintIslandPreview(preview, 5, 4);
    const previewMarkup = preview.innerHTML;
    const previewIds = [...previewMarkup.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]!);

    expect(previewMarkup).toContain('viewBox="0 210 402 450"');
    expect(new Set(menuIds).size).toBe(menuIds.length);
    expect(new Set(previewIds).size).toBe(previewIds.length);
    expect(menuIds.some((id) => previewIds.includes(id))).toBe(false);
  });
});
