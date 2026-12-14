/* Service worker SIMPEG Sulsel: aset statis dari cache (instan), data selalu dari server Apps Script. */
const VERSI = 'simpeg-v1.0.0';
const ASET = ['./', './index.html', './manifest.json', './css/style.css?v=1.0.0', './js/config.js?v=1.0.0', './js/ui.js?v=1.0.0', './js/api.js?v=1.0.0', './js/app.js?v=1.0.0',
  './js/pages/dashboard.js?v=1.0.0', './js/pages/pegawai.js?v=1.0.0', './js/pages/profil.js?v=1.0.0', './js/pages/duk.js?v=1.0.0', './js/pages/pengingat.js?v=1.0.0',
  './js/pages/arsip.js?v=1.0.0', './js/pages/cuti.js?v=1.0.0', './js/pages/lain.js?v=1.0.0', './js/pages/pengaturan.js?v=1.0.0', './js/pages/wa.js?v=1.0.0',
  './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', ev => { ev.waitUntil(caches.open(VERSI).then(c => c.addAll(ASET)).catch(() => { })); self.skipWaiting(); });
self.addEventListener('activate', ev => { ev.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSI).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', ev => {
  const u = new URL(ev.request.url);
  if (ev.request.method !== 'GET' || /script\.google(usercontent)?\.com$/.test(u.hostname)) return;     // data: selalu jaringan
  if (u.origin === location.origin) {
    // stale-while-revalidate untuk aset sendiri
    ev.respondWith(caches.open(VERSI).then(c => c.match(ev.request).then(hit => {
      const net = fetch(ev.request).then(res => { if (res.ok) c.put(ev.request, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })));
    return;
  }
  if (/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/.test(u.hostname)) {
    ev.respondWith(caches.open(VERSI + '-ext').then(c => c.match(ev.request).then(hit => hit || fetch(ev.request).then(res => { c.put(ev.request, res.clone()); return res; }))));
  }
});
