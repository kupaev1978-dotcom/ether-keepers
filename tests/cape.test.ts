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
  it('keeps six raster buildings locked at the start and restored at the end', () => {
    paintCape(0, -1, false, false, 0);
    expect(menuMarkup.match(/class="cape-building is-locked"/g)).toHaveLength(6);
    expect(menuMarkup.match(/data-state="next"/g)).toHaveLength(1);
    expect(menuMarkup.match(/role="button" tabindex="0" aria-label="/g)).toHaveLength(6);
    expect(menuMarkup).toContain('class="cape-diorama-background"');
    expect(menuMarkup).toContain('class="cape-ambient"');
    expect(menuMarkup).toContain('class="cape-cloud ');
    expect(menuMarkup).toContain('class="cape-water-anim"');
    expect(menuMarkup).toContain('class="cape-fall-a"');
    expect(menuMarkup).not.toContain('class="cape-smoke"');

    paintCape(6, -1, false, false, 0);
    expect(menuMarkup.match(/class="cape-building is-built"/g)).toHaveLength(6);
    expect(menuMarkup.match(/data-state="restored"/g)).toHaveLength(6);
    expect(menuMarkup).toContain('data-building="5"');
    expect(menuMarkup.match(/class="cape-site-shadow"/g)).toHaveLength(6);
    expect(menuMarkup).not.toContain('cape-site-blend');
    expect(menuMarkup.match(/<g class="b-ruined">/g)).toHaveLength(6);
    expect(menuMarkup.match(/<g class="b-restored">/g)).toHaveLength(6);
    expect(menuMarkup).toContain('class="cape-smoke"');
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

  it('places interactive fox, guardian and spark heroes over the island', () => {
    paintCape(0, -1, true, true, 3);
    expect(menuMarkup.match(/data-hero="fox"/g)).toHaveLength(1);
    expect(menuMarkup.match(/data-hero="guardian"/g)).toHaveLength(1);
    expect(menuMarkup.match(/data-hero="spark"/g)).toHaveLength(1);
    expect(menuMarkup.match(/class="cape-hit"/g)).toHaveLength(3);
    expect(menuMarkup.match(/class="cape-character-image"/g)).toHaveLength(3);
    expect(menuMarkup).toContain('role="button"');
    expect(menuMarkup).toContain('aria-label="Погладить лисёнка"');
    expect(menuMarkup).not.toContain('Погладить лисёнка и открыть альбом');
    expect(menuMarkup).toContain('aria-label="Поприветствовать Корнестража"');
    expect(menuMarkup).toContain('class="cape-guardian-welcome"');
  });

  it('uses isolated prefixed IDs when the menu and restoration preview coexist', () => {
    paintCape(2, -1, false, false, 0);
    const menuIds = [...menuMarkup.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]!);
    const preview = { innerHTML: '' } as HTMLElement;
    paintIslandPreview(preview, 5, 4);
    const previewMarkup = preview.innerHTML;
    const previewIds = [...previewMarkup.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]!);

    expect(previewMarkup).toContain('viewBox="0 210 402 450"');
    expect(previewMarkup).not.toContain('data-hero=');
    expect(new Set(menuIds).size).toBe(menuIds.length);
    expect(new Set(previewIds).size).toBe(previewIds.length);
    expect(menuIds.some((id) => previewIds.includes(id))).toBe(false);
  });
});
