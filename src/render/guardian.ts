/**
 * Освобождённый Корнестраж: локальный прозрачный WebP-спрайт в SVG-сцене острова.
 */

import guardianSpriteUrl from '../assets/characters/guardian.webp';

/** Корнестраж на мысе: охраняет Древо Эфира и ведёт к повтору боя. */
export function guardianCapeMarkup(_prefix: string, x = 196, y = 396, scale = 0.96): string {
  return (
    `<g class="cape-guardian cape-hero cape-place" data-hero="guardian" role="button" tabindex="0" aria-label="Корнестраж охраняет Древо. Начать бой заново" transform="translate(${x} ${y}) scale(${scale})">` +
    `<rect class="cape-hit" x="-38" y="-126" width="76" height="132" fill="transparent" pointer-events="all"/>` +
    `<ellipse class="cape-sprite-shadow" cx="0" cy="1" rx="31" ry="5.5"/>` +
    `<g class="cape-guardian-walk"><g class="cape-guardian-frame">` +
    `<image class="cape-character-image" href="${guardianSpriteUrl}" x="-41" y="-122" width="82" height="122" preserveAspectRatio="xMidYMax meet"/>` +
    `</g></g></g>`
  );
}
