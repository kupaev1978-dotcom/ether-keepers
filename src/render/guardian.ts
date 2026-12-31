/**
 * Освобождённый Корнестраж: локальный прозрачный WebP-спрайт в SVG-сцене острова.
 */

import guardianSpriteUrl from '../assets/characters/guardian.webp';

/** Корнестраж на мысе: охраняет Древо Эфира и приветствует игрока. */
export function guardianCapeMarkup(_prefix: string, x = 196, y = 396, scale = 0.96): string {
  return (
    `<g class="cape-guardian cape-hero cape-place" data-hero="guardian" role="button" tabindex="0" aria-label="Поприветствовать Корнестража" transform="translate(${x} ${y}) scale(${scale})">` +
    `<rect class="cape-hit" x="-38" y="-126" width="76" height="132" fill="transparent" pointer-events="all"/>` +
    `<ellipse class="cape-sprite-shadow" cx="0" cy="1" rx="31" ry="5.5"/>` +
    `<g class="cape-guardian-walk"><g class="cape-guardian-frame">` +
    `<image class="cape-character-image" href="${guardianSpriteUrl}" x="-41" y="-122" width="82" height="122" preserveAspectRatio="xMidYMax meet"/>` +
    `<g class="cape-guardian-welcome" aria-hidden="true">` +
    `<ellipse class="cape-guardian-heart-glow" cx="0" cy="-68" rx="13" ry="16"/>` +
    `<path class="cape-guardian-leaf leaf-left" d="M-29 -100Q-45 -112-46 -94Q-42 -85-29 -100Z"/>` +
    `<path class="cape-guardian-leaf leaf-right" d="M29 -98Q45 -110 46 -92Q42 -83 29 -98Z"/>` +
    `<path class="cape-guardian-leaf leaf-center" d="M0 -111Q-10 -122-14 -109Q-10 -101 0 -111Z"/>` +
    `</g>` +
    `</g></g></g>`
  );
}
