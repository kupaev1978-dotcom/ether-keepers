/**
 * Единые рисованные SVG-значки интерфейса (пункт 17.5): награды,
 * препятствия, лиги, боты, постройки и способности — в одном стиле игры
 * вместо системных эмодзи. Палитра та же, что у поля: тёплое золото,
 * изумруд, лазурь, аметист и мягкие светящиеся контуры.
 */

const PATHS: Record<string, string> = {
  // Награды и ресурсы
  coin:
    '<circle cx="12" cy="12" r="8.5" fill="#f6c453" stroke="#8a5a12" stroke-width="1.6"/><circle cx="12" cy="12" r="5.2" fill="none" stroke="#8a5a12" stroke-width="1.4"/><path d="M12 8.2l1.1 2.5 2.7.3-2 1.9.5 2.7L12 14.3l-2.3 1.3.5-2.7-2-1.9 2.7-.3z" fill="#8a5a12"/>',
  star: '<path d="M12 2.6l2.8 6 6.6.8-4.9 4.5 1.3 6.5L12 17.2l-5.8 3.2 1.3-6.5L2.6 9.4l6.6-.8z" fill="#f6c453" stroke="#8a5a12" stroke-width="1.3" stroke-linejoin="round"/>',
  lock:
    '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.4" fill="#b9c4d6" stroke="#5b6a82" stroke-width="1.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="#5b6a82" stroke-width="1.8"/><circle cx="12" cy="15" r="1.7" fill="#5b6a82"/>',
  crystal:
    '<path d="M12 2.8l4.6 6.2-4.6 12.2L7.4 9z" fill="#7dd8e8" stroke="#2b7d94" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 2.8v18.4M7.4 9h9.2" stroke="#2b7d94" stroke-width="1" opacity="0.65"/>',
  artifact:
    '<path d="M7 4h10v5c0 2.4-1.6 4-3.6 4.4l.6 3.6h-4l.6-3.6C8.6 13 7 11.4 7 9z" fill="#e8a35c" stroke="#8a5520" stroke-width="1.4" stroke-linejoin="round"/><path d="M9.5 20.5h5" stroke="#8a5520" stroke-width="1.6" stroke-linecap="round"/>',
  bolt: '<path d="M13.2 2.4L5.4 13.6h5.3L9.6 21.6l7.9-11.2h-5.3z" fill="#ffd75e" stroke="#9a6b10" stroke-width="1.3" stroke-linejoin="round"/>',
  palette:
    '<circle cx="12" cy="12" r="9" fill="#f3e9ff" stroke="#7a5fb0" stroke-width="1.5"/><circle cx="8.6" cy="9.4" r="1.9" fill="#e85d75"/><circle cx="13.8" cy="7.8" r="1.9" fill="#f6c453"/><circle cx="15.6" cy="12.4" r="1.9" fill="#4cc38a"/><circle cx="9.4" cy="14.6" r="1.9" fill="#5b9bd5"/><path d="M12 21c0-3 2.2-4.4 4.6-4.4H18" fill="none" stroke="#7a5fb0" stroke-width="1.6" stroke-linecap="round"/>',
  flashlight:
    '<path d="M9 3h6l1 5H8z" fill="#f6c453" stroke="#8a5a12" stroke-width="1.3" stroke-linejoin="round"/><rect x="10.4" y="8" width="3.2" height="8" rx="1" fill="#8a6adf" stroke="#4c3590" stroke-width="1.3"/><path d="M8.5 19.5h7" stroke="#4c3590" stroke-width="2" stroke-linecap="round"/><path d="M12 1.2v1.4M5.8 3l1 1M18.2 3l-1 1" stroke="#ffd75e" stroke-width="1.5" stroke-linecap="round"/>',
  question:
    '<circle cx="12" cy="12" r="9" fill="#cfd8e6" stroke="#66788f" stroke-width="1.5"/><text x="12" y="16.4" text-anchor="middle" font-size="12" font-weight="800" fill="#42536b" font-family="system-ui, sans-serif">?</text>',
  check:
    '<circle cx="12" cy="12" r="9" fill="#4cc38a" stroke="#1e7d4f" stroke-width="1.5"/><path d="M7.8 12.6l2.8 2.8 5.6-6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  trophy:
    '<path d="M7 3.5h10v4.2c0 3-2.2 5.3-5 5.3s-5-2.3-5-5.3z" fill="#f6c453" stroke="#8a5a12" stroke-width="1.5"/><path d="M7 5H4.2c0 3.2 1.8 5 4.3 5.3M17 5h2.8c0 3.2-1.8 5-4.3 5.3" fill="none" stroke="#8a5a12" stroke-width="1.5"/><path d="M12 13v3.2M8.4 20.5h7.2M12 16.2v2.3l-1.6 2h3.2z" fill="#f6c453" stroke="#8a5a12" stroke-width="1.4" stroke-linejoin="round"/>',
  medal:
    '<circle cx="12" cy="14.5" r="6.2" fill="#f6c453" stroke="#8a5a12" stroke-width="1.5"/><path d="M8.8 9.6L6.4 3.4h4l1.6 3.8 1.6-3.8h4l-2.4 6.2" fill="#e85d75" stroke="#8a2f42" stroke-width="1.3" stroke-linejoin="round"/><path d="M12 11.2l1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z" fill="#8a5a12"/>',
  bot:
    '<rect x="4.5" y="8" width="15" height="11" rx="3.2" fill="#9fb4cf" stroke="#4d637f" stroke-width="1.5"/><path d="M12 8V4.8M12 4.8h4" stroke="#4d637f" stroke-width="1.7" stroke-linecap="round"/><circle cx="16" cy="4.8" r="1.6" fill="#f6c453" stroke="#8a5a12" stroke-width="1.1"/><circle cx="9" cy="13" r="1.8" fill="#22334d"/><circle cx="15" cy="13" r="1.8" fill="#22334d"/><path d="M9.4 16.6h5.2" stroke="#4d637f" stroke-width="1.6" stroke-linecap="round"/>',
  spark:
    '<path d="M12 2.5l1.9 6.1 6.4.1-5.1 3.8 1.8 6.1-5-3.7-5 3.7 1.8-6.1-5.1-3.8 6.4-.1z" fill="#ffd75e" stroke="#9a6b10" stroke-width="1.2" stroke-linejoin="round"/><circle cx="12" cy="11.5" r="2.1" fill="#fff3c9"/>',
  // Лиги: медальон цвета лиги
  'league-1':
    '<circle cx="12" cy="12" r="8.6" fill="#c97e4f" stroke="#7c4a26" stroke-width="1.6"/><circle cx="12" cy="12" r="5" fill="none" stroke="#7c4a26" stroke-width="1.3"/><path d="M12 9.4l.8 1.7 1.9.2-1.4 1.3.3 1.9-1.6-.9-1.6.9.3-1.9-1.4-1.3 1.9-.2z" fill="#7c4a26"/>',
  'league-2':
    '<circle cx="12" cy="12" r="8.6" fill="#35b06f" stroke="#17603a" stroke-width="1.6"/><path d="M12 5.6c2.4 1.6 3.6 3.6 3.6 6 0 2.6-1.6 4.4-3.6 6.8-2-2.4-3.6-4.2-3.6-6.8 0-2.4 1.2-4.4 3.6-6z" fill="#bff0d4" stroke="#17603a" stroke-width="1.2"/>',
  'league-3':
    '<circle cx="12" cy="12" r="8.6" fill="#4f9fd8" stroke="#20597f" stroke-width="1.6"/><path d="M12 6.4c2.8 2.2 4.2 4 4.2 6a4.2 4.2 0 1 1-8.4 0c0-2 1.4-3.8 4.2-6z" fill="#d9f1ff" stroke="#20597f" stroke-width="1.2"/>',
  'league-4':
    '<circle cx="12" cy="12" r="8.6" fill="#9a6adf" stroke="#56318f" stroke-width="1.6"/><path d="M12 5.8l2 4.3 4.7.6-3.5 3.2 1 4.6L12 16.3l-4.2 2.2 1-4.6-3.5-3.2 4.7-.6z" fill="#eadcff" stroke="#56318f" stroke-width="1.1" stroke-linejoin="round"/>',
  'league-5':
    '<circle cx="12" cy="12" r="8.6" fill="#f6c453" stroke="#8a5a12" stroke-width="1.6"/><path d="M7.5 5.5h9v4.4c0 2.8-2 4.9-4.5 4.9s-4.5-2.1-4.5-4.9z" fill="#ffe08a" stroke="#8a5a12" stroke-width="1.2"/><path d="M12 14.8v2M9.4 19.4h5.2" stroke="#8a5a12" stroke-width="1.4" stroke-linecap="round"/>',
  'league-6':
    '<circle cx="12" cy="12" r="8.6" fill="#2b2b52" stroke="#f6c453" stroke-width="1.6"/><path d="M12 6.4l1.6 3.4 3.7.5-2.7 2.5.7 3.6L12 14.6l-3.3 1.8.7-3.6-2.7-2.5 3.7-.5z" fill="#ffe08a"/>',
  // Препятствия на HUD
  ice: '<path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9" stroke="#bfe9ff" stroke-width="2.2" stroke-linecap="round"/><path d="M12 3l-2.4 2.6M12 3l2.4 2.6M12 21l-2.4-2.6M12 21l2.4-2.6" stroke="#bfe9ff" stroke-width="1.8" stroke-linecap="round"/>',
  fog: '<path d="M4 9.5h16M6.5 13h13M4 16.5h16" stroke="#cfd8e6" stroke-width="2.2" stroke-linecap="round"/>',
  dark: '<path d="M12 3a9 9 0 1 0 9 9c-5 0-9-4-9-9z" fill="#3a3f66" stroke="#9aa5cc" stroke-width="1.4" stroke-linejoin="round"/>',
  chain: '<circle cx="8" cy="8" r="3.6" fill="none" stroke="#b9c4d6" stroke-width="2"/><circle cx="16" cy="16" r="3.6" fill="none" stroke="#b9c4d6" stroke-width="2"/><path d="M10.6 10.6l2.8 2.8" stroke="#b9c4d6" stroke-width="2.2" stroke-linecap="round"/>',
  crate: '<rect x="4.5" y="6" width="15" height="13" rx="1.6" fill="#b07b3f" stroke="#6e4a1e" stroke-width="1.5"/><path d="M4.5 10.5h15M12 6v13M4.5 19l7.5-8.5M19.5 10.5L12 19" stroke="#6e4a1e" stroke-width="1.2"/>',
  stone: '<path d="M5 17.5L7.5 8.5 12 5l6 2.5 1.5 10z" fill="#9aa5b5" stroke="#59677a" stroke-width="1.5" stroke-linejoin="round"/><path d="M7.5 8.5L12 12l3-4.5M12 12v6.5" stroke="#59677a" stroke-width="1.1"/>',
  vine: '<path d="M6 20C6 12 10 6 18 4M6 20c4 0 8-1 10-4M10 12c2-1 4 0 5 2" fill="none" stroke="#4cc38a" stroke-width="2.2" stroke-linecap="round"/><path d="M15 5.5c2 .3 3.4 1.4 4 3.2-1.8.4-3.4-.2-4.4-1.6z" fill="#4cc38a"/>',
  heat: '<path d="M12 3c1 3.4 4.4 5.4 4.4 9a4.4 4.4 0 1 1-8.8 0c0-1.8.8-3 1.8-4.4.5 1 1.2 1.7 2.1 2C11.3 7.6 11.6 5.2 12 3z" fill="#f0803c" stroke="#8f3d10" stroke-width="1.4" stroke-linejoin="round"/>',
  root: '<path d="M12 3v7M12 10c-3 0-5 1.6-6 4M12 10c3 0 5 1.6 6 4M12 10v8M12 14c-2 .6-3.4 2-4 4M12 14c2 .6 3.4 2 4 4" fill="none" stroke="#a97c50" stroke-width="2.2" stroke-linecap="round"/>',
  thorn: '<path d="M4 20L14 6M7 15.5l5-1M10 11l5-1" stroke="#7fae56" stroke-width="2.2" stroke-linecap="round"/><path d="M14 6l4.5-2.5-.8 5z" fill="#c9a227" stroke="#7a6112" stroke-width="1.1" stroke-linejoin="round"/>',
  mirror: '<rect x="6" y="3.5" width="12" height="15" rx="2" fill="#d9f1ff" stroke="#8a6adf" stroke-width="1.6"/><path d="M9 15.5l4.5-8M12 16.5l3-5.5" stroke="#8a6adf" stroke-width="1.5" stroke-linecap="round"/><path d="M9 21.5h6" stroke="#8a6adf" stroke-width="1.8" stroke-linecap="round"/>',
  // Постройки и боссы (стиль: силуэт + золото, как печати)
  bridge:
    '<path d="M3 15c3-5 6-7.5 9-7.5S18 10 21 15" fill="none" stroke="#c97e4f" stroke-width="2.4" stroke-linecap="round"/><path d="M3 15h18M5 15v4M19 15v4M9.5 10.6V19M14.5 10.6V19M12 8.6V19" stroke="#c97e4f" stroke-width="1.7"/>',
  lantern:
    '<path d="M9 3.5h6M10 3.5v3h4v-3M8 6.5h8l1 8H7z" fill="#f6c453" stroke="#8a5a12" stroke-width="1.4" stroke-linejoin="round"/><rect x="10" y="14.5" width="4" height="3" fill="#8a5a12"/><path d="M8.5 20.5h7" stroke="#8a5a12" stroke-width="1.8" stroke-linecap="round"/>',
  tower:
    '<path d="M9 21V9l3-4.5L15 9v12z" fill="#b9c4d6" stroke="#59677a" stroke-width="1.5" stroke-linejoin="round"/><path d="M9 13h6M9 17h6" stroke="#59677a" stroke-width="1.3"/><circle cx="12" cy="10.5" r="1.3" fill="#f6c453"/>',
  hut:
    '<path d="M4 11L12 4.5 20 11" fill="none" stroke="#8a5a12" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.5 10.5V19h11v-8.5" fill="#e8c98a" stroke="#8a5a12" stroke-width="1.5" stroke-linejoin="round"/><path d="M10.5 19v-4.5h3V19" fill="#8a5a12"/>',
  fountain:
    '<path d="M12 4v6M12 10c-2.5 0-4.5 1.6-5 4M12 10c2.5 0 4.5 1.6 5 4" stroke="#4f9fd8" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M5 15.5h14c-.4 2.6-2.4 4.5-7 4.5s-6.6-1.9-7-4.5z" fill="#9fd8ef" stroke="#20597f" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 4l-1.6 2.2h3.2z" fill="#4f9fd8"/>',
  heart:
    '<path d="M12 20.5C6 16.5 3.5 13.4 3.5 9.9c0-2.6 2-4.6 4.5-4.6 1.7 0 3.2.9 4 2.2.8-1.3 2.3-2.2 4-2.2 2.5 0 4.5 2 4.5 4.6 0 3.5-2.5 6.6-8.5 10.6z" fill="#e85d75" stroke="#8a2f42" stroke-width="1.4" stroke-linejoin="round"/>',
  heartBlue:
    '<path d="M12 20.5C6 16.5 3.5 13.4 3.5 9.9c0-2.6 2-4.6 4.5-4.6 1.7 0 3.2.9 4 2.2.8-1.3 2.3-2.2 4-2.2 2.5 0 4.5 2 4.5 4.6 0 3.5-2.5 6.6-8.5 10.6z" fill="#4f9fd8" stroke="#20597f" stroke-width="1.4" stroke-linejoin="round"/>',
  heartGold:
    '<path d="M12 20.5C6 16.5 3.5 13.4 3.5 9.9c0-2.6 2-4.6 4.5-4.6 1.7 0 3.2.9 4 2.2.8-1.3 2.3-2.2 4-2.2 2.5 0 4.5 2 4.5 4.6 0 3.5-2.5 6.6-8.5 10.6z" fill="#f6c453" stroke="#8a5a12" stroke-width="1.4" stroke-linejoin="round"/>',
  sail:
    '<path d="M12 3v14M12 4l6 7h-6M12 7L7.5 12H12" fill="#f3e9ff" stroke="#7a5fb0" stroke-width="1.4" stroke-linejoin="round"/><path d="M4 19.5c2.5-1.6 5.2-2.4 8-2.4s5.5.8 8 2.4c-2.5 1.4-5.2 2.1-8 2.1s-5.5-.7-8-2.1z" fill="#4f9fd8" stroke="#20597f" stroke-width="1.2"/>',
  wheel:
    '<circle cx="12" cy="12" r="3.2" fill="#b07b3f" stroke="#6e4a1e" stroke-width="1.4"/><circle cx="12" cy="12" r="8" fill="none" stroke="#b07b3f" stroke-width="2.2"/><path d="M12 4v5.8M12 14.2V20M4 12h5.8M14.2 12H20M6.3 6.3l4.1 4.1M13.6 13.6l4.1 4.1M17.7 6.3l-4.1 4.1M10.4 13.6l-4.1 4.1" stroke="#b07b3f" stroke-width="1.8"/>',
  hammer:
    '<path d="M4 5.5h9l-1.2 4.4H5.2z" fill="#9aa5b5" stroke="#59677a" stroke-width="1.4" stroke-linejoin="round"/><path d="M10.5 9.5L19 18l-2.4 2.4L8 12z" fill="#b07b3f" stroke="#6e4a1e" stroke-width="1.3" stroke-linejoin="round"/>',
  drop:
    '<path d="M12 3.5c3 3.6 5.2 6.3 5.2 9.3a5.2 5.2 0 1 1-10.4 0c0-3 2.2-5.7 5.2-9.3z" fill="#4f9fd8" stroke="#20597f" stroke-width="1.4" stroke-linejoin="round"/><circle cx="9.8" cy="12.4" r="1.5" fill="#d9f1ff"/>',
  sprout:
    '<path d="M12 21v-8M12 13c0-3-2.2-5-5.5-5.2C6.7 11 8.9 13 12 13zM12 11c0-3 2.2-5 5.5-5.2C17.3 9 15.1 11 12 11z" fill="#4cc38a" stroke="#1e7d4f" stroke-width="1.3" stroke-linejoin="round"/>',
  terraces:
    '<path d="M4 19h16M6 14.5h13M8.5 10h10M11 5.5h6" stroke="#c97e4f" stroke-width="2.2" stroke-linecap="round"/><path d="M12 5.5V19" stroke="#c97e4f" stroke-width="1.5"/>',
  bee:
    '<ellipse cx="12" cy="13.5" rx="5.5" ry="4.6" fill="#f6c453" stroke="#8a5a12" stroke-width="1.4"/><path d="M9.8 9.6c0 2.6 0 5.4 0 8M14.2 9.6c0 2.6 0 5.4 0 8" stroke="#8a5a12" stroke-width="1.5"/><path d="M9.5 9.8C7.8 6.8 9 4.2 11.5 4.2c1.2 2 .4 4.4-2 5.6zM14.5 9.8c2-1.2 2.8-3.6 1.6-5.6 2.5 0 3.7 2.6 2 5.6z" fill="#d9f1ff" stroke="#7fa8c9" stroke-width="1.1"/>',
  windmill:
    '<path d="M8 21l1.8-9h4.4L16 21z" fill="#e8c98a" stroke="#8a5a12" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 10L5 4M12 10l7-6M12 10l-6 6M12 10l6 6" stroke="#8a5a12" stroke-width="1.9" stroke-linecap="round"/><circle cx="12" cy="10" r="1.8" fill="#f6c453" stroke="#8a5a12" stroke-width="1.2"/>',
  barn:
    '<path d="M4 20V9l8-5 8 5v11z" fill="#c97e4f" stroke="#7c4a26" stroke-width="1.5" stroke-linejoin="round"/><path d="M9.5 20v-6h5v6M9.5 14h5M12 14v6" stroke="#7c4a26" stroke-width="1.3"/>',
  tree:
    '<path d="M12 3.5c3.4 2.6 5 5.4 5 8.2H7c0-2.8 1.6-5.6 5-8.2z" fill="#35b06f" stroke="#17603a" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 11.7V20M8.5 20.5h7" stroke="#8a5a12" stroke-width="1.8" stroke-linecap="round"/>',
  wave:
    '<path d="M3 9c2-2.4 4-2.4 6 0s4 2.4 6 0 4-2.4 6 0M3 14.5c2-2.4 4-2.4 6 0s4 2.4 6 0 4-2.4 6 0" fill="none" stroke="#4f9fd8" stroke-width="2.2" stroke-linecap="round"/>',
  gear:
    '<circle cx="12" cy="12" r="3" fill="#9aa5b5" stroke="#59677a" stroke-width="1.4"/><path d="M12 3v3.4M12 17.6V21M3 12h3.4M17.6 12H21M5.6 5.6l2.4 2.4M16 16l2.4 2.4M18.4 5.6L16 8M8 16l-2.4 2.4" stroke="#59677a" stroke-width="2.2" stroke-linecap="round"/>',
  sun:
    '<circle cx="12" cy="12" r="4.6" fill="#f6c453" stroke="#8a5a12" stroke-width="1.4"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8" stroke="#8a5a12" stroke-width="1.8" stroke-linecap="round"/>',
  moon:
    '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 1 0 10.5 10.5z" fill="#cfd8e6" stroke="#66788f" stroke-width="1.4" stroke-linejoin="round"/>',
  flame:
    '<path d="M12 3c1 3.4 4.4 5.4 4.4 9a4.4 4.4 0 1 1-8.8 0c0-1.8.8-3 1.8-4.4.5 1 1.2 1.7 2.1 2C11.3 7.6 11.6 5.2 12 3z" fill="#f0803c" stroke="#8f3d10" stroke-width="1.4" stroke-linejoin="round"/>',
  gem:
    '<path d="M7 4h10l3 5-8 11L4 9z" fill="#9a6adf" stroke="#56318f" stroke-width="1.4" stroke-linejoin="round"/><path d="M4 9h16M12 20L9.5 9 12 4l2.5 5z" stroke="#56318f" stroke-width="1.1"/>',
  crown:
    '<path d="M4 18l-1-9 5.5 4L12 5l3.5 8L21 9l-1 9z" fill="#f6c453" stroke="#8a5a12" stroke-width="1.4" stroke-linejoin="round"/><circle cx="12" cy="16.4" r="1.5" fill="#e85d75"/>',
  shield:
    '<path d="M12 3l7 2.5V11c0 4.8-3 8.3-7 10-4-1.7-7-5.2-7-10V5.5z" fill="#4f9fd8" stroke="#20597f" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 7v7M8.8 10.5h6.4" stroke="#20597f" stroke-width="1.6" stroke-linecap="round"/>',
  starBig:
    '<path d="M12 2.6l2.8 6 6.6.8-4.9 4.5 1.3 6.5L12 17.2l-5.8 3.2 1.3-6.5L2.6 9.4l6.6-.8z" fill="#f6c453" stroke="#8a5a12" stroke-width="1.3" stroke-linejoin="round"/>',
  generic:
    '<circle cx="12" cy="12" r="8.4" fill="#8a6adf" stroke="#4c3590" stroke-width="1.5"/><path d="M12 5.6l1.9 4.1 4.5.6-3.3 3.1.8 4.4L12 15.7l-3.9 2.1.8-4.4-3.3-3.1 4.5-.6z" fill="#eadcff"/>',
};

/** Эмодзи построек/боссов из данных → ключ рисованного значка. */
const EMOJI_TO_ICON: Record<string, string> = {
  '🌉': 'bridge',
  '🏮': 'lantern',
  '🗼': 'tower',
  '🏚️': 'hut',
  '⛲': 'fountain',
  '💚': 'heart',
  '💙': 'heartBlue',
  '💛': 'heartGold',
  '⛵': 'sail',
  '⚙️': 'gear',
  '⚒️': 'hammer',
  '💧': 'drop',
  '🌾': 'terraces',
  '🌱': 'sprout',
  '🐝': 'bee',
  '🎡': 'windmill',
  '🏺': 'artifact',
  '🌳': 'tree',
  '🌊': 'wave',
  '☀️': 'sun',
  '🌙': 'moon',
  '🔥': 'flame',
  '👑': 'crown',
  '🛡️': 'shield',
  '⭐': 'starBig',
  '🌟': 'starBig',
  '🥉': 'league-1',
  '💜': 'league-4',
  '🏆': 'trophy',
  '🏅': 'medal',
  '🤖': 'bot',
  '🪙': 'coin',
  '💎': 'crystal',
  '🔒': 'lock',
  '❄️': 'ice',
  '🌫️': 'fog',
  '🌑': 'dark',
  '⛓️': 'chain',
  '📦': 'crate',
  '🪨': 'stone',
  '🌿': 'vine',
  '🌵': 'thorn',
  '🪞': 'mirror',
  '🔦': 'flashlight',
  '🎨': 'palette',
  '⚡': 'bolt',
  '✨': 'spark',
  '❔': 'question',
  '✓': 'check',
};

/** SVG-значок по ключу; неизвестный ключ даёт нейтральную звезду. */
export function gameIcon(name: string, size = 22): string {
  const body = PATHS[name] ?? PATHS.generic ?? '';
  return `<svg class="game-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">${body}</svg>`;
}

/**
 * Значок по эмодзи из игровых данных (поле icon у построек, боссов, лиг,
 * кристаллов и артефактов). Если эмодзи неизвестен, возвращается он сам —
 * интерфейс не ломается.
 */
export function iconForEmoji(emoji: string, size = 22): string {
  const key = EMOJI_TO_ICON[emoji];
  return key ? gameIcon(key, size) : escapeFallback(emoji);
}

function escapeFallback(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Значок лиги по её уровню (1–6). */
export function leagueIcon(tier: number, size = 22): string {
  const clamped = Math.min(6, Math.max(1, Math.floor(tier) || 1));
  return gameIcon(`league-${clamped}`, size);
}
