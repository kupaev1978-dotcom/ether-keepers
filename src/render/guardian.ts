/**
 * Освобождённый Корнестраж: локальный прозрачный WebP-спрайт в SVG-сцене острова.
 */

import guardianSpriteUrl from '../assets/characters/guardian.webp';

/** Корнестраж на траве Изумрудного мыса после победы над ним. */
export function guardianCapeMarkup(_prefix: string, x = 158, y = 600, scale = 1.08): string {
  return `<g class="cape-guardian cape-place" transform="translate(${x} ${y}) scale(${scale})"><ellipse class="cape-sprite-shadow" cx="0" cy="1" rx="31" ry="5.5"/><image class="cape-character-image" href="${guardianSpriteUrl}" x="-41" y="-122" width="82" height="122" preserveAspectRatio="xMidYMax meet"/></g>`;
}
