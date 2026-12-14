/* =====================================================================
   ui.js — ikon, utilitas tampilan, toast, modal, laci, menu, format,
   avatar & foto, ekspor Excel/cetak, berkas → base64.
   ===================================================================== */
'use strict';
const ICONS = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  list: '<path d="M10 6h11M10 12h11M10 18h11"/><path d="M4 6h1v4M4 10h2M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>',
  alarm: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M5 3 2 6M22 6l-3-3M6.38 18.7 4 21M17.64 18.67 20 21"/>',
  folder: '<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>',
  calcheck: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="m9 16 2 2 4-4"/>',
  approve: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 8h6M7 12h4M7 16h2"/><path d="m13 15 2 2 4-4"/>',
  chart: '<path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="5" rx="1"/><rect x="12" y="8" width="3" height="9" rx="1"/><rect x="17" y="5" width="3" height="12" rx="1"/>',
  gear: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5M12 7v5l4 2"/>',
  wa: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/>',
  contact: '<rect x="3" y="4" width="18" height="18" rx="2"/><circle cx="12" cy="11" r="3"/><path d="M7 20.66V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.66M8 2v2M16 2v2"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', panel: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  down: '<path d="m6 9 6 6 6-6"/>', up: '<path d="m18 15-6-6-6 6"/>', left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>', updown: '<path d="m7 15 5 5 5-5M7 9l5-5 5 5"/>',
  filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54z"/>', dl: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
  print: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
  vdots: '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>', hdots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  check: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', cloud: '<path d="M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2"/><path d="M12 12v9M16 16l-4-4-4 4"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M10 9H8M16 13H8M16 17H8"/>',
  eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>', eyeoff: '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61M2 2l20 20"/>',
  edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>', trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>', lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>', alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  okc: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>', xc: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>', clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>', building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
  bank: '<path d="M3 22h18M6 18v-7M10 18v-7M14 18v-7M18 18v-7M12 2l9 5H3z"/>', refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  note: '<path d="M15.5 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3Z"/><path d="M15 3v6h6"/>', task: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
  tag: '<path d="M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.42l8.7 8.7a2.43 2.43 0 0 0 3.42 0l6.58-6.58a2.43 2.43 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>', phone2: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>', ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>', help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>', arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  ext: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>', zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>', sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  move: '<path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20"/>', copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  walk: '<circle cx="13" cy="4" r="2"/><path d="m9 22 2-7 3 3v6M7 12l3-3 2 2 3 1M9.5 9 7 7"/>', idcard: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M15 8h2M15 12h2M7 16h10"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>', home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>'
};
function ic(n, cls) { return '<svg class="i ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[n] || ICONS.info) + '</svg>'; }
function e(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.from((r || document).querySelectorAll(s)); }
function num(n) { return Number(n || 0).toLocaleString('id-ID'); }
const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const BLN3 = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
function tgl(s, pendek) { if (!s) return '-'; const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/); if (!m) return e(s); return Number(m[3]) + ' ' + (pendek ? BLN3 : BLN)[Number(m[2]) - 1] + ' ' + m[1]; }
function tglJam(s) { if (!s) return '-'; const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/); return m ? tgl(s, true) + ', ' + m[4] + '.' + m[5] : tgl(s, true); }
function today() { const d = new Date(Date.now() + 8 * 3600e3); return d.toISOString().slice(0, 10); }
function addDays(s, n) { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function relatif(s) {
  if (!s) return ''; const t = new Date(String(s).replace(' ', 'T') + (String(s).length <= 19 ? '+08:00' : '')).getTime(), d = (Date.now() - t) / 1000;
  if (isNaN(d)) return tgl(s, true); if (d < 60) return 'baru saja'; if (d < 3600) return Math.floor(d / 60) + ' menit lalu'; if (d < 86400) return Math.floor(d / 3600) + ' jam lalu'; if (d < 172800) return 'kemarin'; return tgl(s, true);
}
function inisial(n) { const w = String(n || '?').replace(/^(Dr|Drs|Dra|Ir|H|Hj|Prof)\.?\s+/gi, '').split(/[\s,]+/).filter(x => x && /^[A-Za-z]/.test(x)); return ((w[0] || '?')[0] + ((w[1] || '')[0] || '')).toUpperCase(); }
function warnaAv(s) { let h = 0; for (const c of String(s || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 'c' + (h % 6 + 1); }
function namaL(p) { return [p.Gelar_Depan, p.Nama].filter(Boolean).join(' ') + (p.Gelar_Belakang ? ', ' + p.Gelar_Belakang : ''); }
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function hp08(v) { let s = String(v || '').replace(/[^0-9+]/g, '').replace(/^\+/, ''); if (s.startsWith('62')) s = '0' + s.slice(2); else if (s.startsWith('8')) s = '0' + s; return s; }

/* ---------- Avatar & foto (cache lokal per versi foto) ---------- */
function av(nip, nama, ver, cls) {
  return '<span class="av ' + (cls || '') + ' ' + warnaAv(nip || nama) + '" data-foto="' + e(nip || '') + '" data-ver="' + e(ver || '') + '">' + e(inisial(nama)) + '</span>';
}
const Foto = {
  q: new Set(), t: null, mem: {},
  key(n, v) { return 'ft:' + n + ':' + v; },
  get(n, v) { if (!v) return null; const k = this.key(n, v); if (this.mem[k]) return this.mem[k]; try { const x = localStorage.getItem(k); if (x) this.mem[k] = x; return x; } catch (er) { return null; } },
  put(n, v, d) { const k = this.key(n, v); this.mem[k] = d; try { localStorage.setItem(k, d); } catch (er) { Foto.bersih(); } },
  bersih() { try { Object.keys(localStorage).filter(k => k.startsWith('ft:')).slice(0, 200).forEach(k => localStorage.removeItem(k)); } catch (er) { } },
  hydrate(root) {
    $$('[data-foto]', root).forEach(el => {
      const n = el.dataset.foto, v = el.dataset.ver; if (!n || !v || el.dataset.done) return;
      const d = this.get(n, v);
      if (d) { el.innerHTML = '<img alt="" src="' + d + '">'; el.dataset.done = 1; } else this.q.add(n + '|' + v);
    });
    if (this.q.size && !this.t) this.t = setTimeout(() => this.flush(), 30);
  },
  async flush() {
    this.t = null; const items = Array.from(this.q).slice(0, 60); items.forEach(x => this.q.delete(x));
    if (!items.length || !API.token) return;
    const ver = {}; items.forEach(x => { const [n, v] = x.split('|'); ver[n] = v; });
    const r = await API.call('foto.get', { nips: Object.keys(ver) }, { silent: true });
    if (r && r.success) Object.keys(r.data || {}).forEach(n => { this.put(n, ver[n], r.data[n]); $$('[data-foto="' + n + '"]').forEach(el => { if (el.dataset.ver === ver[n]) { el.innerHTML = '<img alt="" src="' + r.data[n] + '">'; el.dataset.done = 1; } }); });
    if (this.q.size) this.t = setTimeout(() => this.flush(), 50);
  }
};

/* ---------- Toast ---------- */
function toast(msg, jenis) {
  jenis = jenis || 'ok';
  const el = document.createElement('div'); el.className = 'toast ' + jenis; el.setAttribute('role', 'status');
  el.innerHTML = ic(jenis === 'err' ? 'xc' : jenis === 'warn' ? 'alert' : jenis === 'info' ? 'info' : 'okc') + '<div class="grow">' + e(msg) + '</div>';
  $('#toasts').appendChild(el); setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(() => el.remove(), 300); }, jenis === 'err' ? 6000 : 3500);
}

/* ---------- Lapisan: laci, modal, menu ---------- */
const Layer = {
  stack: [],
  open(html, cls, onClose) {
    const bd = document.createElement('div'); bd.className = 'backdrop';
    const el = document.createElement('div'); el.className = cls; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.innerHTML = html;
    document.body.append(bd, el);
    const item = { bd, el, onClose }; this.stack.push(item);
    bd.onclick = () => this.close(item);
    $$('[data-close]', el).forEach(b => b.onclick = () => this.close(item));
    setTimeout(() => { const f = $('[autofocus], .inp, .sel, .ta, button.pri', el); if (f) f.focus(); }, 30);
    return item;
  },
  close(item) {
    item = item || this.stack[this.stack.length - 1]; if (!item) return;
    this.stack = this.stack.filter(x => x !== item); item.bd.remove(); item.el.remove(); if (item.onClose) item.onClose();
  },
  closeAll() { while (this.stack.length) this.close(); }
};
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') { if ($('.menu')) Menu.close(); else Layer.close(); } });
function drawer(judul, sub, body, foot, opt) {
  opt = opt || {};
  return Layer.open('<div class="dh"><div class="grow"><h2>' + e(judul) + '</h2>' + (sub ? '<p>' + e(sub) + '</p>' : '') + '</div><button class="x-btn" data-close aria-label="Tutup">' + ic('x') + '</button></div>' +
    '<div class="db">' + body + '</div>' + (foot ? '<div class="df">' + foot + '</div>' : ''), 'drawer' + (opt.lebar ? ' w' : ''), opt.onClose);
}
function modal(body, opt) { return Layer.open(body, 'modal', opt && opt.onClose); }
function konfirmasi(judul, pesan, opt) {
  opt = opt || {};
  return new Promise(res => {
    let jawab = null;
    const m = modal('<h2>' + e(judul) + '</h2><p class="muted">' + pesan + '</p>' + (opt.input ? '<div class="fld" style="margin-top:14px"><label>' + e(opt.input) + (opt.wajib ? ' <span class="req">*</span>' : '') + '</label><textarea class="ta" id="kf-in" placeholder="' + e(opt.placeholder || '') + '"></textarea></div>' : '') +
      '<div class="mf"><button class="btn" data-close>Batal</button><button class="btn ' + (opt.bahaya ? 'danger' : 'pri') + '" id="kf-ok">' + e(opt.ok || 'Ya, lanjutkan') + '</button></div>', { onClose: () => res(jawab) });
    $('#kf-ok', m.el).onclick = () => {
      const v = opt.input ? $('#kf-in', m.el).value.trim() : true;
      if (opt.wajib && !v) { $('#kf-in', m.el).classList.add('err'); $('#kf-in', m.el).focus(); return; }
      jawab = v === '' ? true : v; Layer.close(m);
    };
  });
}
const Menu = {
  el: null,
  open(anchor, items) {
    this.close();
    const m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu');
    m.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : it.h ? '<div class="mh">' + e(it.h) + '</div>' : '<button data-i="' + i + '" class="' + (it.bahaya ? 'dang' : '') + '" role="menuitem">' + (it.ic ? ic(it.ic, 's') : '') + e(it.t) + '</button>').join('');
    document.body.appendChild(m); this.el = m;
    const r = anchor.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
    let left = r.right - w; if (left < 8) left = Math.min(r.left, innerWidth - w - 8);
    let top = r.bottom + 6; if (top + h > innerHeight - 8) top = Math.max(8, r.top - h - 6);
    m.style.left = left + 'px'; m.style.top = top + 'px';
    m.onclick = ev => { const b = ev.target.closest('button[data-i]'); if (!b) return; const it = items[b.dataset.i]; this.close(); it.fn && it.fn(); };
    setTimeout(() => document.addEventListener('click', this._out = ev => { if (!m.contains(ev.target)) this.close(); }), 0);
  },
  close() { if (this.el) { this.el.remove(); this.el = null; document.removeEventListener('click', this._out); } }
};

/* ---------- Komponen kecil ---------- */
function pillStatusPeg(s, verif) {
  if (verif) return '<span class="pill warn">Belum Diverifikasi</span>';
  return s === 'Aktif' ? '<span class="pill ok">Aktif</span>' : '<span class="pill bad">' + e(s === 'Aktif' ? 'Aktif' : 'Nonaktif') + '</span>';
}
const STATUS_CUTI = {
  MENUNGGU_ATASAN: ['wait', 'Menunggu Atasan'], MENUNGGU_KEPEGAWAIAN: ['teal', 'Menunggu Kepegawaian'], DISETUJUI: ['ok', 'Disetujui'],
  DITOLAK_ATASAN: ['bad', 'Ditolak Atasan'], DITOLAK_KEPEGAWAIAN: ['bad', 'Ditolak'], DIBATALKAN: ['gray', 'Dibatalkan']
};
function pillCuti(s) { const x = STATUS_CUTI[s] || ['gray', s]; return '<span class="pill ' + x[0] + '">' + e(x[1]) + '</span>'; }
function langkahCuti(c) {
  const s = c.Status, tanpaAtasan = !c.NIP_Atasan;
  const st = (cls, n, t) => '<span class="st ' + cls + '"><i>' + (cls === 'ok' ? '✓' : cls === 'no' ? '✕' : n) + '</i>' + t + '</span>';
  const a = s === 'MENUNGGU_ATASAN' ? 'now' : s === 'DITOLAK_ATASAN' ? 'no' : (tanpaAtasan ? 'ok' : 'ok');
  const k = s === 'MENUNGGU_KEPEGAWAIAN' ? 'now' : s === 'DISETUJUI' ? 'ok' : s === 'DITOLAK_KEPEGAWAIAN' ? 'no' : '';
  return '<div class="steps">' + st('ok', 1, 'Diajukan') + '<span class="ln ok"></span>' + st(a, 2, tanpaAtasan ? 'Atasan (-)' : 'Atasan') +
    '<span class="ln ' + (k === 'now' ? 'now' : k === 'ok' ? 'ok' : k === 'no' ? 'no' : '') + '"></span>' + st(k, 3, 'Kepegawaian') + '</div>';
}
function kosong(judul, pesan, aksi) {
  return '<div class="empty"><div class="art">' + ic('folder') + '</div><b>' + e(judul) + '</b>' + (pesan ? '<div class="small">' + e(pesan) + '</div>' : '') + (aksi || '') + '</div>';
}
function skel(n, cls) { return Array.from({ length: n || 4 }, () => '<div class="sk ' + (cls || 'sk-row') + '"></div>').join(''); }
function pager(total, hal, per, sizes) {
  const n = Math.max(1, Math.ceil(total / per)); hal = Math.min(hal, n);
  const pg = []; const add = p => pg.push('<button data-pg="' + p + '" class="' + (p === hal ? 'on' : '') + '">' + p + '</button>');
  if (n <= 7) for (let i = 1; i <= n; i++) add(i);
  else { add(1); if (hal > 3) pg.push('<span>…</span>'); for (let i = Math.max(2, hal - 1); i <= Math.min(n - 1, hal + 1); i++) add(i); if (hal < n - 2) pg.push('<span>…</span>'); add(n); }
  return '<div class="pager"><div class="sz">Tampil <select class="sel sm" data-per style="width:76px">' + (sizes || [10, 20, 50]).map(s => '<option ' + (s === per ? 'selected' : '') + '>' + s + '</option>').join('') + '</select> per halaman</div>' +
    '<nav aria-label="Halaman"><button class="txt" data-pg="' + (hal - 1) + '" ' + (hal <= 1 ? 'disabled' : '') + '>‹ Sebelumnya</button>' + pg.join('') + '<button class="txt nx" data-pg="' + (hal + 1) + '" ' + (hal >= n ? 'disabled' : '') + '>Berikutnya ›</button></nav></div>';
}
function opsi(list, pilih, kosongTeks) {
  return (kosongTeks !== undefined ? '<option value="">' + e(kosongTeks) + '</option>' : '') + list.map(o => { const v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o; return '<option value="' + e(v) + '" ' + (String(v) === String(pilih) ? 'selected' : '') + '>' + e(t) + '</option>'; }).join('');
}
function fld(label, input, opt) { opt = opt || {}; return '<div class="fld ' + (opt.full ? 'full' : '') + '"><label>' + e(label) + (opt.req ? ' <span class="req">*</span>' : '') + '</label>' + input + (opt.hint ? '<div class="hint">' + e(opt.hint) + '</div>' : '') + '<div class="msg"></div></div>'; }
function formData(root) { const o = {}; $$('[name]', root).forEach(el => { if (el.type === 'checkbox') o[el.name] = el.checked; else if (el.type !== 'file') o[el.name] = el.value.trim(); }); return o; }
function sibuk(btn, on, teks) { if (!btn) return; if (on) { btn.dataset.t = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>' + (teks || 'Memproses…'); } else { btn.disabled = false; if (btn.dataset.t) btn.innerHTML = btn.dataset.t; } }

/* ---------- Berkas ---------- */
function bacaB64(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(file); }); }
function kecilkanFoto(file, size) {
  size = size || 128;
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
      const s = Math.min(img.width, img.height); x.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', .78));
    };
    img.onerror = rej; img.src = url;
  });
}
function unduhB64(b64, nama, mime) {
  const bin = atob(b64), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  const blob = new Blob([arr], { type: mime || 'application/octet-stream' }), url = URL.createObjectURL(blob);
  if (/pdf|image/.test(mime || '') && !/Mobi|Android/i.test(navigator.userAgent)) { const w = window.open(url, '_blank'); if (w) { setTimeout(() => URL.revokeObjectURL(url), 60000); return; } }
  const a = document.createElement('a'); a.href = url; a.download = nama || 'berkas'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
}
function dropzone(id, teks, accept) {
  return '<label class="drop" id="' + id + '"><span class="ci">' + ic('cloud') + '</span><b class="small" style="color:var(--tx)">' + e(teks || 'Klik untuk unggah berkas') + '</b><span class="xs muted">PDF, JPG, atau PNG (maks. ' + ((App.setting || {}).BATAS_UNGGAH_MB || 2) + ' MB)</span>' +
    '<span class="xs b nm" style="color:var(--teal)"></span><input type="file" hidden accept="' + (accept || 'application/pdf,image/jpeg,image/png') + '"></label>';
}
function pasangDrop(root, id) {
  const d = $('#' + id, root), inp = $('input', d);
  ['dragover', 'dragenter'].forEach(ev => d.addEventListener(ev, x => { x.preventDefault(); d.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => d.addEventListener(ev, () => d.classList.remove('over')));
  d.addEventListener('drop', x => { x.preventDefault(); if (x.dataTransfer.files[0]) { inp.files = x.dataTransfer.files; inp.dispatchEvent(new Event('change')); } });
  inp.addEventListener('change', () => { $('.nm', d).textContent = inp.files[0] ? inp.files[0].name + ' (' + Math.round(inp.files[0].size / 1024) + ' KB)' : ''; });
  return {
    async ambil() {
      const f = inp.files[0]; if (!f) return null;
      const maks = Number((App.setting || {}).BATAS_UNGGAH_MB || 2) * 1024 * 1024;
      if (f.size > maks) throw new Error('Ukuran berkas melebihi ' + (maks / 1048576) + ' MB.');
      if (!/pdf|jpeg|png/.test(f.type)) throw new Error('Format berkas harus PDF, JPG, atau PNG.');
      return { name: f.name, mime: f.type, b64: await bacaB64(f) };
    }
  };
}

/* ---------- Ekspor Excel (SheetJS dimuat saat dibutuhkan) & cetak ---------- */
let _xlsx = null;
function muatXlsx() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  if (_xlsx) return _xlsx;
  _xlsx = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; s.onload = () => res(window.XLSX); s.onerror = () => { _xlsx = null; rej(new Error('Gagal memuat pustaka Excel. Periksa koneksi internet.')); }; document.head.appendChild(s); });
  return _xlsx;
}
async function eksporExcel(nama, sheets) {
  try {
    const X = await muatXlsx(), wb = X.utils.book_new();
    Object.keys(sheets).forEach(n => { const ws = X.utils.json_to_sheet(sheets[n]); ws['!cols'] = Object.keys(sheets[n][0] || {}).map(k => ({ wch: Math.min(40, Math.max(10, String(k).length + 2)) })); X.utils.book_append_sheet(wb, ws, n.slice(0, 31)); });
    X.writeFile(wb, nama.replace(/[\\/:*?"<>|]/g, '-') + '.xlsx');
  } catch (er) { toast(er.message, 'err'); }
}
async function bacaExcel(file) {
  const X = await muatXlsx(), buf = await file.arrayBuffer(), wb = X.read(buf, { type: 'array', cellDates: true });
  const out = {}; wb.SheetNames.forEach(n => { out[n] = X.utils.sheet_to_json(wb.Sheets[n], { defval: '', raw: false, dateNF: 'yyyy-mm-dd' }); });
  return out;
}
function cetak(judul, html) {
  const w = window.open('', '_blank'); if (!w) { toast('Izinkan jendela pop-up untuk mencetak.', 'warn'); return; }
  w.document.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><title>' + e(judul) + '</title><style>body{font-family:Arial,sans-serif;font-size:11px;margin:24px;color:#111}h1{font-size:15px;margin:0 0 2px}h2{font-size:12px;font-weight:normal;margin:0 0 14px;color:#444}table{width:100%;border-collapse:collapse}th,td{border:1px solid #999;padding:4px 6px;text-align:left;vertical-align:top}th{background:#eee}@page{size:landscape;margin:12mm}</style></head><body>' + html + '<script>onload=()=>{print()}<\/script></body></html>');
  w.document.close();
}
