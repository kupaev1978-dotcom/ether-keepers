/* Хранители Эфира — service worker. Сгенерирован при сборке. */
/* Cache-first для оболочки и ассетов, network-first для навигаций. */
const VERSION = "v0.19.7";
const CACHE_PREFIX = "ether-keepers-";
const CACHE = CACHE_PREFIX + VERSION;
const PRECACHE = ["./","./index.html","./assets/island12-mobile-background-BQvNEF2Y.webp","./assets/island12-story-panorama-Dips9KaQ.webp","./assets/island2-mobile-background-BRzry67W.webp","./assets/island02-pier-restored-Dpw5X03k.webp","./assets/island02-waterwheel-restored-BLfgwqxN.webp","./assets/island02-forge-restored-D_U1_ZnT.webp","./assets/island02-watchtower-restored-DUyRnHfb.webp","./assets/island02-threshold-heart-restored-BbdbvIw8.webp","./assets/island03-sun-terrace-restored-70WqmB3B.webp","./assets/island04-moon-observatory-restored-Dm7u4AFP.webp","./assets/island05-amethyst-spire-restored-DbYjarQX.webp","./assets/island07-star-smelter-restored-CkACgE29.webp","./assets/island02-bathhouse-restored-BBzOCA-l.webp","./assets/island09-star-gate-restored-CgzWh08p.webp","./assets/island08-mirror-hall-restored-BQhMB-BN.webp","./assets/island11-reflected-light-lighthouse-restored-CJr4xmRE.webp","./assets/island10-ether-eye-restored-BLt2NwEN.webp","./assets/island12-route-tower-restored-Dza3mEHc.webp","./assets/island12-dawn-conduit-restored-BySWECco.webp","./assets/island12-flow-knot-restored-CywbCIYB.webp","./assets/island12-route-observatory-restored-68mR6PvC.webp","./assets/island12-light-prism-restored-CrjZl8vM.webp","./assets/island12-dawn-conduit-ruined-Bilxe8jX.webp","./assets/island12-route-tower-ruined-CHLEzk2y.webp","./assets/island12-sequential-light-beacon-restored-CQxXbfb-.webp","./assets/island12-light-prism-ruined-DLUwW2X8.webp","./assets/island12-flow-knot-ruined-DJzgOKdc.webp","./assets/island12-sequential-light-beacon-ruined-DwbBojs-.webp","./assets/boss-lumis-12-avatar-DhFo1l-F.webp","./assets/island12-luma-DfPhOwDb.webp","./assets/boss-lumis-12-LhBw7laH.webp","./assets/island2-nero-pF1eIxPz.webp","./assets/island3-sola-BQ70A7f7.webp","./assets/island4-lun-DMWXqTOh.webp","./assets/island5-ellian-D1WvJw3x.webp","./assets/island6-veya-UxD7qs-g.webp","./assets/island7-bram-CdzypO0G.webp","./assets/island8-iris-BiWZIj18.webp","./assets/island9-tarn-BNfRA7jy.webp","./assets/island10-echo-CjBujHeh.webp","./assets/island11-lira-D66rv-tm.webp","./assets/island2-story-panorama-CF9SvGR5.webp","./assets/island06-wind-tree-restored-CmxmkUPB.webp","./assets/island12-route-observatory-ruined-yHDjwJzk.webp","./assets/story-breath-BD94RvMg.webp","./assets/story-tree-4RvJMmDc.webp","./assets/story-egg-B3YbsPYj.webp","./assets/story-fusion-DHpxZBbR.webp","./assets/story-fox-QWp9qDGn.webp","./assets/spark-BpyyFcrA.webp","./assets/story-journey-CWSCpDO_.webp","./assets/fox-WF-jrVXf.webp","./assets/background-6qhit3q0.webp","./assets/bridge-restored-Cr5gV1Kf.webp","./assets/bridge-ruined-Dpn9u7gZ.webp","./assets/pier-restored-Cqgb-QXV.webp","./assets/pier-ruined-C5k1Yh6R.webp","./assets/lighthouse-ruined-DoJ0MbbE.webp","./assets/hut-restored-D3NK0y0P.webp","./assets/lighthouse-restored-BrF7cSYT.webp","./assets/hut-ruined-PliUrcV8.webp","./assets/garden-ruined-BBX0thL5.webp","./assets/heart-restored-DrGw2MX4.webp","./assets/garden-restored-CHAKaM7D.webp","./assets/heart-ruined-DY0totwW.webp","./assets/sevra-B3pUxAyc.jpg","./assets/island18-drifting-bridges-z7GEB7r5.jpg","./assets/ilara-bVDp673w.jpg","./assets/taro-DNPLhyhn.jpg","./assets/island22-ether-abyss-5L4bJMZQ.jpg","./assets/island17-cloud-labyrinths-Bnur4HsQ.jpg","./assets/island20-depth-veins-B2TY_CJY.jpg","./assets/island19-wind-nests-C5jj9PA_.jpg","./assets/island21-crystal-mines-CVp7Owrs.jpg","./assets/rules-rocket-77K2P_9b.webp","./assets/rules-bomb-CLxq5gN2.webp","./assets/rules-dragon-CMQCYH6Y.webp","./assets/rules-obstacle-fog-_d2QABBP.webp","./assets/rules-sphere-CguYSSf3.webp","./assets/rules-obstacle-dark-CyoJMqgJ.webp","./assets/rules-obstacle-chain-BZRMhHRL.webp","./assets/rules-basics-Cbhg_OjY.webp","./assets/guardian-d_Z10bcV.webp","./assets/index-C5g-SkrI.css","./assets/game-render-DnjDFs6r.js","./assets/game-systems-BvwLjr3U.js","./assets/levels-early-BnpWGlCI.js","./assets/levels-island12-13-CEPYxzKT.js","./assets/levels-island14-16-DmhRuRn-.js","./assets/levels-island17-19-CNNr9Bgb.js","./assets/levels-island20-22-DyiqUx1g.js","./assets/game-ui-0MSxq2Hk.js","./assets/pixi-vendor-B4OajIoD.js","./assets/vendor-BDVEgEkl.js","./assets/index-BXVlFKpm.js","./ROADMAP.md","./manifest.webmanifest","./favicon.png","./apple-touch-icon.png"];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      // Новая версия ждёт: активируется по сообщению страницы между партиями.
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html'))),
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    }),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
