/** Полный локальный паспорт второго сюжетного острова Главы II. */
export interface Island12BuildingAsset {
  id: string;
  name: string;
  restoredAsset: string;
  ruinedAsset: string;
}

export const ISLAND12_BUILDINGS: Island12BuildingAsset[] = [
  { id: 'island12-building1', name: 'Проводник рассвета', restoredAsset: '/src/assets/island12/buildings/island12-dawn-conduit-restored.webp', ruinedAsset: '/src/assets/island12/buildings/island12-dawn-conduit-ruined.webp' },
  { id: 'island12-building2', name: 'Башня маршрутов', restoredAsset: '/src/assets/island12/buildings/island12-route-tower-restored.webp', ruinedAsset: '/src/assets/island12/buildings/island12-route-tower-ruined.webp' },
  { id: 'island12-building3', name: 'Призма света', restoredAsset: '/src/assets/island12/buildings/island12-light-prism-restored.webp', ruinedAsset: '/src/assets/island12/buildings/island12-light-prism-ruined.webp' },
  { id: 'island12-building4', name: 'Узел потоков', restoredAsset: '/src/assets/island12/buildings/island12-flow-knot-restored.webp', ruinedAsset: '/src/assets/island12/buildings/island12-flow-knot-ruined.webp' },
  { id: 'island12-building5', name: 'Обсерватория пути', restoredAsset: '/src/assets/island12/buildings/island12-route-observatory-restored.webp', ruinedAsset: '/src/assets/island12/buildings/island12-route-observatory-ruined.webp' },
  { id: 'island12-building6', name: 'Маяк последовательного света', restoredAsset: '/src/assets/island12/buildings/island12-sequential-light-beacon-restored.webp', ruinedAsset: '/src/assets/island12/buildings/island12-sequential-light-beacon-ruined.webp' },
];

export const ISLAND12_RESIDENT = {
  name: 'Люма',
  role: 'Проводница света',
  portrait: '/src/assets/characters/island12-luma.webp',
};

export const ISLAND12_BOSS = {
  id: 'lumen-warden',
  name: 'Люмис',
  title: 'Страж последнего маршрута',
  phases: ['Разорванный маршрут', 'Зеркальный поток', 'Сердце маяка'] as const,
  reward: 'Открывает финальную сцену острова и безопасный маршрут дальше',
};

export const ISLAND12_AUDIO = {
  musicTheme: 'ether-route',
  ambient: 'storm-wind',
  status: 'reuse-existing-offline-mix' as const,
};

export const ISLAND12_PASSPORT = {
  id: 12,
  levelRange: [311, 320] as const,
  mechanic: 'conveyor-heat',
  background: '/src/assets/island/island12-vertical-background.webp',
  mobileBackground: '/src/assets/island/island12-mobile-background.webp',
  panorama: '/src/assets/island/island12-story-panorama.webp',
  resident: ISLAND12_RESIDENT,
  buildings: ISLAND12_BUILDINGS,
  boss: ISLAND12_BOSS,
  audio: ISLAND12_AUDIO,
} as const;
