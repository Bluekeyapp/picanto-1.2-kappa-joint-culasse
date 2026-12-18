// Garde le guide sur le téléphone pour qu'il s'ouvre sans internet. Changez la version quand les fichiers changent.
const CACHE = 'culasse-60739b567d96';
const FONTS = 'culasse-polices';
const FILES = ["./", "index.html", "style.css", "etapes.js", "script.js", "manifest.webmanifest", "icone-180.png", "icone-192.png", "icone-512.png", "img/p006_42.webp", "img/p006_46.webp", "img/p015_136.webp", "img/p015_138.webp", "img/p016_152.webp", "img/p016_154.webp", "img/p016_156.webp", "img/p017_161.webp", "img/p017_165.webp", "img/p018_173.webp", "img/p018_175.webp", "img/p018_177.webp", "img/p019_181.webp", "img/p019_183.webp", "img/p019_185.webp", "img/p020_189.webp", "img/p020_193.webp", "img/p021_201.webp", "img/p023_221.webp", "img/p027_253.webp", "img/p028_267.webp", "img/p028_269.webp", "img/p028_271.webp", "img/p028_273.webp", "img/p029_277.webp", "img/p029_279.webp", "img/p029_281.webp", "img/p029_283.webp", "img/p030_287.webp", "img/p030_289.webp", "img/p030_291.webp", "img/p030_293.webp", "img/p031_297.webp", "img/p031_299.webp", "img/p031_301.webp", "img/p031_303.webp", "img/p032_315.webp", "img/p035_345.webp", "img/p036_349.webp", "img/p038_355.webp", "img/p039_359.webp", "img/p039_361.webp", "img/p040_365.webp", "img/p041_369.webp", "img/p041_371.webp", "img/p042_375.webp", "img/p045_383.webp", "img/p046_396.webp", "img/p046_398.webp", "img/p047_412.webp", "img/p047_414.webp", "img/p047_416.webp", "img/p047_418.webp", "img/p048_426.webp", "img/p048_428.webp", "img/p049_439.webp", "img/p052_459.webp", "img/p058_493.webp", "img/p058_495.webp", "img/p059_498.webp", "img/p059_499.webp", "img/p101_807.webp", "img/p105_834.webp", "img/p114_911.webp", "img/p115_925.webp", "img/p116_929.webp", "img/p116_931.webp", "img/p116_933.webp", "img/p118_946.webp", "img/p119_960.webp", "img/p119_962.webp", "img/p119_964.webp", "img/p120_968.webp", "img/p123_999.webp"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('culasse-') && k !== CACHE && k !== FONTS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, host = new URL(r.url).hostname;
  if (host === 'fonts.googleapis.com' || host === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(c => c.match(r).then(hit => hit || fetch(r).then(x => { c.put(r, x.clone()); return x; }))));
    return;
  }
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).catch(() => r.mode === 'navigate' ? caches.match('./') : Response.error())));
});
