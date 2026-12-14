/* =====================================================================
   api.js — komunikasi ke GAS (fetch POST text/plain), cache lokal SWR,
   cek "tidak berubah" (_v), dedupe & penggabung batch, drain antrean,
   pemanas server, pengukur kinerja (Perf.table()).
   ===================================================================== */
'use strict';
const READ = /^(boot|peg\.list|peg\.detail|foto\.get|usulan\.list|duk\.list|dash\.stats|rem\.list|tugas\.list|cuti\.saya|cuti\.antrean|cuti\.rekap|cuti\.kalender|saldo\.list|dok\.list|notif\.list|catatan\.list|audit\.list|user\.list|ref\.get|crm\.list|crm\.detail|notif\.config|notif\.queue|wa\.blastList|sys\.status|wa\.audience)$/;
const Perf = {
  log: [],
  add(a, ms, srv, cached) { this.log.push({ aksi: a, total: ms, server: srv || 0, jaringan: ms - (srv || 0), cache: cached ? '✓' : '' }); if (this.log.length > 300) this.log.shift(); },
  table() { console.table(this.log.slice(-40)); },
  summary() { const g = {}; this.log.forEach(x => { (g[x.aksi] = g[x.aksi] || []).push(x.total); }); console.table(Object.keys(g).map(k => ({ aksi: k, n: g[k].length, rata2: Math.round(g[k].reduce((a, b) => a + b, 0) / g[k].length) }))); }
};
window.Perf = Perf;

const API = {
  url: (window.APP_CONFIG || {}).GAS_URL || '',
  token: localStorage.getItem('simpeg.token') || '',
  nip: localStorage.getItem('simpeg.nip') || '',
  mem: {}, inflight: {}, epoch: 0, watchers: {},
  siap() { return /^https:\/\/script\.google(usercontent)?\.com\/.+/.test(this.url) && !/GANTI|XXXX/.test(this.url); },
  setToken(t, nip) {
    this.token = t || ''; if (nip !== undefined) this.nip = nip || '';
    try { if (t) { localStorage.setItem('simpeg.token', t); localStorage.setItem('simpeg.nip', this.nip); } else { localStorage.removeItem('simpeg.token'); } } catch (er) { }
  },

  /** Panggilan mentah ke server */
  async raw(body, opt) {
    opt = opt || {};
    if (!this.siap()) throw new Error('Konfigurasi belum lengkap: isi GAS_URL di js/config.js dengan URL /exec Apps Script.');
    const t0 = performance.now(), ctrl = new AbortController(), to = setTimeout(() => ctrl.abort(), opt.timeout || 60000);
    try {
      const res = await fetch(this.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: ctrl.signal, redirect: 'follow' });
      const txt = await res.text();
      let j; try { j = JSON.parse(txt); } catch (er) { throw new Error('Server membalas tidak valid. Pastikan deployment Apps Script diatur "Siapa saja".'); }
      Perf.add(body.action, Math.round(performance.now() - t0), j.ms, j.cached || j.nm);
      return j;
    } catch (er) {
      if (er.name === 'AbortError') throw new Error('Server terlalu lama merespons. Coba lagi.');
      if (/Failed to fetch|NetworkError|Load failed/i.test(er.message)) throw new Error(navigator.onLine ? 'Tidak dapat terhubung ke server.' : 'Anda sedang offline.');
      throw er;
    } finally { clearTimeout(to); }
  },

  /** Panggilan satu aksi (tulis atau baca langsung). Menangani sesi berakhir. */
  async call(action, data, opt) {
    opt = opt || {};
    let r;
    try { r = await this.raw({ action, data: data || {}, token: this.token, _v: opt._v }, opt); }
    catch (er) { if (!opt.silent) toast(er.message, 'err'); return { success: false, message: er.message, net: true }; }
    this.tanganiKode(r);
    if (!r.success && !opt.silent && r.code !== 'AUTH' && r.code !== 'GANTI_SANDI') toast(r.message || 'Terjadi kesalahan.', 'err');
    return r;
  },
  tanganiKode(r) {
    if (r && r.code === 'AUTH' && this.token) { this.setToken(''); App.keluar(true); }
    if (r && r.code === 'GANTI_SANDI') App.wajibGanti();
  },

  /** Tulis: setelah sukses semua cache ditandai basi (epoch), drain antrean bila perlu. */
  async write(action, data, opt) {
    const r = await this.call(action, data, opt);
    if (r.success) {
      this.epoch++;
      Object.keys(this.mem).forEach(k => { this.mem[k].t = 0; });
      this.simpanCache();
      const notifAktif = App.setting && (App.setting.NOTIF_WA_AKTIF === 'YA' || App.setting.NOTIF_EMAIL_AKTIF === 'YA');
      if (r.job || (notifAktif && /^(cuti\.|dok\.|usulan\.|user\.)/.test(action))) this.drain();
      setTimeout(() => this.segarkanWatcher(), 30);
    }
    return r;
  },

  /* ---------- Cache SWR (memori + localStorage) ---------- */
  key(action, data) { return this.nip + '|' + action + '|' + JSON.stringify(data || {}); },
  muatCache() {
    try { const raw = localStorage.getItem('simpeg.cache.' + this.nip); if (raw) this.mem = JSON.parse(raw) || {}; } catch (er) { this.mem = {}; }
  },
  simpanCache: debounce(function () {
    try {
      const keys = Object.keys(API.mem).sort((a, b) => (API.mem[b].u || 0) - (API.mem[a].u || 0)).slice(0, 60), o = {};
      keys.forEach(k => { o[k] = API.mem[k]; });
      localStorage.setItem('simpeg.cache.' + API.nip, JSON.stringify(o));
    } catch (er) { try { localStorage.removeItem('simpeg.cache.' + API.nip); } catch (e2) { } }
  }, 400),
  ambilCache(action, data) { return this.mem[this.key(action, data)] || null; },

  /** Ambil data baca: langsung dari cache bila ada; ke server bila basi (dengan _v → "tidak berubah"). */
  async get(action, data, opt) {
    opt = opt || {};
    const k = this.key(action, data), c = this.mem[k], maxAge = opt.maxAge === undefined ? 20000 : opt.maxAge;
    if (c && !opt.fresh && Date.now() - c.t < maxAge) return c.d;
    const ik = this.epoch + '|' + k;
    if (this.inflight[ik]) return this.inflight[ik];
    const p = (async () => {
      const r = await Batcher.add(action, data, c && !opt.fresh ? c.vk : undefined);
      if (r && r.success) {
        if (r.nm && c) { c.t = Date.now(); c.u = Date.now(); this.simpanCache(); return c.d; }
        this.mem[k] = { d: r.data, vk: r.vk || null, t: Date.now(), u: Date.now() }; this.simpanCache();
        return r.data;
      }
      if (r && !r.success && !r.net && !opt.silent && r.code !== 'AUTH') toast(r.message || 'Gagal memuat data.', 'err');
      if (c) return c.d;
      throw new Error((r && r.message) || 'Gagal memuat data.');
    })();
    this.inflight[ik] = p; p.then(() => delete this.inflight[ik], () => delete this.inflight[ik]);
    return p;
  },

  /** Pantau data untuk halaman: panggil cb(data, {cache:true}) segera bila ada cache, lalu lagi bila server membawa versi baru. */
  watch(id, action, data, cb, opt) {
    opt = opt || {};
    const k = this.key(action, data), c = this.mem[k], w = { action, data, cb, opt, hash: c ? JSON.stringify(c.d).length + ':' + (c.vk || '') : null, aktif: true };
    this.watchers[id] = w;
    if (c) cb(c.d, { cache: true });
    const muat = async (fresh) => {
      try {
        const d = await this.get(action, data, { maxAge: fresh ? 0 : (opt.maxAge === undefined ? 20000 : opt.maxAge), fresh: false });
        if (!w.aktif || this.watchers[id] !== w) return;
        const n = this.mem[k], h = n ? JSON.stringify(n.d).length + ':' + (n.vk || '') : '';
        if (h !== w.hash) { w.hash = h; cb(d, { cache: false }); }
      } catch (er) { if (!c && w.aktif && opt.onError) opt.onError(er); }
    };
    w.muat = muat;
    muat(false);
    return w;
  },
  stopWatch(prefix) { Object.keys(this.watchers).forEach(id => { if (!prefix || id.indexOf(prefix) === 0) { this.watchers[id].aktif = false; delete this.watchers[id]; } }); },
  segarkanWatcher() { Object.values(this.watchers).forEach(w => w.muat && w.muat(true)); },

  /* ---------- Antrean notifikasi & pekerjaan latar ---------- */
  drain: debounce(async function () {
    for (let i = 0; i < 2; i++) {
      const r = await API.call('drain', {}, { silent: true, timeout: 45000 });
      if (!r.success || (!r.data.notif && !r.data.job)) break;
      await sleep(400);
    }
  }, 600),

  /** Panaskan server (GET ringan) maks. 1×/4 menit per lingkup */
  warm(scope) {
    if (!this.siap()) return;
    const k = 'simpeg.warm.' + scope, last = Number(sessionStorage.getItem(k) || 0);
    if (Date.now() - last < 240000) return;
    sessionStorage.setItem(k, String(Date.now()));
    fetch(this.url + '?w=' + scope, { mode: 'no-cors' }).catch(() => { });
  }
};
API.muatCache();

/* ---------- Penggabung batch: permintaan baca pada tik yang sama → 1 eksekusi server ---------- */
const Batcher = {
  q: null,
  add(action, data, v) {
    return new Promise(res => {
      if (!this.q) { this.q = []; setTimeout(() => this.flush(), 0); }
      this.q.push({ action, data: data || {}, _v: v, res });
    });
  },
  async flush() {
    const q = this.q; this.q = null;
    for (let i = 0; i < q.length; i += 10) {
      const part = q.slice(i, i + 10);
      if (part.length === 1) { const x = part[0]; x.res(await API.call(x.action, x.data, { _v: x._v, silent: true })); continue; }
      let r;
      try { r = await API.raw({ action: 'batch', token: API.token, calls: part.map(x => ({ action: x.action, data: x.data, _v: x._v })) }); }
      catch (er) { part.forEach(x => x.res({ success: false, message: er.message, net: true })); continue; }
      if (!r.success) { API.tanganiKode(r); part.forEach(x => x.res(r)); continue; }
      part.forEach((x, j) => { const rr = r.results[j] || { success: false }; API.tanganiKode(rr); x.res(rr); });
    }
  }
};
