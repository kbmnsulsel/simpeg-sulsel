/* =====================================================================
   app.js — status aplikasi, login, kerangka (sidebar/header/rail),
   router hash, pencarian, prefetch, polling adaptif, PWA.
   ===================================================================== */
'use strict';
const Pages = window.Pages || (window.Pages = {});
const App = {
  me: null, ref: {}, setting: {}, unit: localStorage.getItem('simpeg.unit') || '', route: null, notif: 0, tugas: 0, installEv: null, sbMini: localStorage.getItem('simpeg.sbmini') === '1',

  /* ---------- Peran ---------- */
  is(r) { const p = (this.me && this.me.peran) || []; if (r === 'ADMIN') return p.includes('SA') || p.includes('ADMIN'); if (r === 'ATASAN') return !!(this.me && this.me.isAtasan); return p.includes(r); },
  get manajer() { return this.is('ADMIN') || this.is('PIMPINAN'); },
  get pegawaiTerhubung() { return this.me && !this.me.darurat; },
  unitNama(k) { const u = (this.ref.REF_UNIT_KERJA || []).find(x => x.Kode_Unit === k); return u ? u.Nama_Unit : (k || '-'); },
  units() { return (this.ref.REF_UNIT_KERJA || []).filter(u => u.Aktif !== 'TIDAK' && (this.me.cakupan === 'ALL' || u.Kode_Unit === this.me.cakupan)); },
  pangkat(k) { const p = (this.ref.REF_PANGKAT_GOL || []).find(x => x.Kode === k); return p ? p.Pangkat + ' (' + p.Kode.replace('PPPK-', '') + ')' : (k || '-'); },
  jenisCuti(k) { return (this.ref.REF_JENIS_CUTI || []).find(x => x.Kode === k) || { Nama: k }; },
  unitAktif() { return this.me && this.me.cakupan === 'ALL' ? this.unit : ''; },

  /* ---------- Mulai ---------- */
  async start() {
    window.addEventListener('hashchange', () => this.go());
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => { });
    window.addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); this.installEv = ev; });
    const h = location.hash;
    if (/^#\/verifikasi\//.test(h)) return this.go();
    if (!API.siap()) return this.halamanKonfig();
    if (!API.token) { API.warm('pub'); return this.halamanLogin(); }
    const cached = API.ambilCache('boot', {});
    if (cached) { this.terapkanBoot(cached); this.shell(); this.go(); }
    const d = await API.get('boot', {}, { maxAge: 0, silent: true }).catch(er => { if (!cached) this.gagalBoot(er); return null; });
    if (!d || !API.token) return;
    const awal = !cached || JSON.stringify(cached.me) !== JSON.stringify(d.me) || JSON.stringify(cached.ref) !== JSON.stringify(d.ref);
    this.terapkanBoot(d);
    if (awal) { this.shell(); this.go(); } else this.badge();
    if (d.me.wajibGanti) this.wajibGanti();
    this.prefetch(); this.polling();
  },
  terapkanBoot(d) { this.me = d.me; this.ref = d.ref || {}; this.setting = d.setting || {}; this.notif = d.notifUnread || 0; this.peranLabel = d.peranLabel || {}; this.events = d.events || []; if (this.me.cakupan !== 'ALL') this.unit = ''; },
  gagalBoot(er) {
    $('#root').innerHTML = '<div class="auth"><div class="box center"><div class="logo-mark">' + ic('bank') + '</div><h1>Tidak dapat memuat</h1><p class="sub">' + e(er.message) + '</p><button class="btn pri block" onclick="location.reload()">Coba lagi</button><button class="btn ghost block" style="margin-top:8px" onclick="App.keluar()">Keluar</button></div></div>';
  },
  prefetch() {
    const run = () => {
      const list = [['tugas.list', {}]];
      if (this.manajer) list.push(['dash.stats', { unit: this.unitAktif() }], ['peg.list', {}], ['rem.list', { unit: this.unitAktif() }]);
      else if (this.is('ATASAN')) list.push(['peg.list', {}]);
      if (this.pegawaiTerhubung) list.push(['cuti.saya', {}]);
      if (this.manajer || this.is('ATASAN')) list.push(['cuti.antrean', {}]);
      list.forEach(x => API.get(x[0], x[1], { maxAge: 60000, silent: true }).then(d => { if (x[0] === 'tugas.list') this.setTugas(d); }).catch(() => { }));
    };
    (window.requestIdleCallback || (f => setTimeout(f, 300)))(run);
  },
  setTugas(d) { this.tugasData = d; this.tugas = (d.tugas || []).filter(t => t.jenis === 'cuti').reduce((a, t) => a + (parseInt(t.judul) || 0), 0); this.badge(); },
  polling() {
    if (this._poll) return;
    let aktif = Date.now();
    ['pointerdown', 'keydown', 'touchstart', 'focus'].forEach(ev => addEventListener(ev, () => { aktif = Date.now(); }, { passive: true }));
    let last = Date.now();
    this._poll = setInterval(async () => {
      if (document.visibilityState !== 'visible' || !API.token) return;
      const idle = Date.now() - aktif > 120000, jeda = idle ? 300000 : 60000;
      if (Date.now() - last < jeda) return; last = Date.now();
      const d = await API.get('boot', {}, { maxAge: 0, silent: true }).catch(() => null);
      if (d) { this.notif = d.notifUnread || 0; this.badge(); }
      API.get('tugas.list', {}, { maxAge: 0, silent: true }).then(x => this.setTugas(x)).catch(() => { });
      API.segarkanWatcher();
    }, 15000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') last = 0; });
  },

  /* ---------- Halaman tanpa login ---------- */
  halamanKonfig() {
    $('#root').innerHTML = '<div class="auth"><div class="box"><div class="logo-mark">' + ic('bank') + '</div><h1>Konfigurasi belum lengkap</h1><p class="sub">Isi alamat server di berkas <code>js/config.js</code>.</p>' +
      '<div class="notice yl"><div>Buka <b>js/config.js</b>, ganti <code>GANTI_DENGAN_URL_EXEC_APPS_SCRIPT</code> dengan URL Aplikasi Web Apps Script (berakhiran <b>/exec</b>), lalu kirim ulang ke GitHub.</div></div></div></div>';
  },
  halamanLogin(pesan) {
    Layer.closeAll();
    $('#root').innerHTML = '<div class="auth"><form class="box" id="f-login" autocomplete="on"><div class="logo-mark">' + ic('bank') + '</div><h1>SIMPEG Sulsel</h1><p class="sub">Kanwil ATR/BPN Sulawesi Selatan</p>' +
      (pesan ? '<div class="notice warn" style="margin-bottom:16px">' + ic('info') + '<div>' + e(pesan) + '</div></div>' : '') +
      '<div class="stack">' + fld('NIP (18 Digit)', '<input class="inp" name="nip" inputmode="numeric" autocomplete="username" placeholder="Masukkan 18 digit NIP" required>') +
      fld('Kata Sandi', '<div class="pw"><input class="inp" name="password" type="password" autocomplete="current-password" placeholder="Masukkan kata sandi" required><button type="button" class="ib plain" id="tg-pw" aria-label="Tampilkan sandi">' + ic('eye') + '</button></div>') +
      '<button class="btn pri block" style="height:46px" id="b-login">Masuk</button></div>' +
      '<p class="center small muted" style="margin-top:18px">Lupa kata sandi? <b style="color:var(--tx)">Hubungi admin unit</b></p></form></div>';
    const f = $('#f-login');
    $('#tg-pw').onclick = () => { const i = $('[name=password]', f); i.type = i.type === 'password' ? 'text' : 'password'; $('#tg-pw').innerHTML = ic(i.type === 'password' ? 'eye' : 'eyeoff'); };
    f.onsubmit = async ev => {
      ev.preventDefault(); const d = formData(f), b = $('#b-login');
      sibuk(b, true, 'Memeriksa…');
      const r = await API.call('auth.login', { nip: d.nip, password: d.password, origin: location.origin + location.pathname.replace(/index\.html$/, '') }, { silent: true });
      sibuk(b, false);
      if (!r.success) { toast(r.message || 'Gagal masuk.', 'err'); return; }
      API.setToken(r.data.token, r.data.nip); API.mem = {}; API.muatCache();
      location.hash = '#/dashboard'; this.start();
    };
    setTimeout(() => $('[name=nip]', f).focus(), 50);
  },
  wajibGanti() {
    if ($('#f-wg')) return;
    const m = modal('<form id="f-wg"><h2>Ganti kata sandi sementara</h2><p class="muted small">Demi keamanan, kata sandi sementara wajib diganti sebelum memakai aplikasi.</p><div class="stack" style="margin-top:14px">' +
      fld('Kata sandi baru', '<input class="inp" name="baru" type="password" autocomplete="new-password" required>', { hint: 'Minimal 8 karakter, berisi huruf dan angka.' }) +
      fld('Ulangi kata sandi baru', '<input class="inp" name="ulang" type="password" autocomplete="new-password" required>') + '</div>' +
      '<div class="mf"><button type="button" class="btn ghost" id="wg-out">Keluar</button><button class="btn pri">Simpan</button></div></form>');
    m.bd.onclick = null;
    $('#wg-out', m.el).onclick = () => this.keluar();
    $('#f-wg', m.el).onsubmit = async ev => {
      ev.preventDefault(); const d = formData(m.el);
      if (d.baru !== d.ulang) return toast('Ulangan kata sandi tidak sama.', 'err');
      const r = await API.call('auth.gantiSandi', { baru: d.baru });
      if (r.success) { API.setToken(r.data.token); Layer.close(m); toast('Kata sandi diganti. Selamat bekerja!'); API.get('boot', {}, { maxAge: 0 }).then(x => { this.terapkanBoot(x); this.shell(); this.go(); }); }
    };
  },
  async keluar(sesiHabis) {
    if (!sesiHabis && API.token) API.call('auth.logout', {}, { silent: true });
    API.setToken(''); API.stopWatch(); Layer.closeAll(); clearInterval(this._poll); this._poll = null; this.me = null;
    try { localStorage.removeItem('simpeg.cache.' + API.nip); } catch (er) { }
    API.mem = {};
    location.hash = '#/login'; this.halamanLogin(sesiHabis ? 'Sesi Anda berakhir. Silakan masuk kembali.' : '');
  },

  /* ---------- Kerangka ---------- */
  menu() {
    const m = this.manajer, atasan = this.is('ATASAN'), admin = this.is('ADMIN'), peg = this.pegawaiTerhubung;
    return [
      { g: '', it: [['dashboard', 'Dashboard', 'grid'], ['notifikasi', 'Notifikasi', 'bell', 'notif'], ['kalender', 'Kalender Cuti', 'cal']] },
      { g: 'Kepegawaian', it: [m || atasan ? ['pegawai', 'Data Pegawai', 'users'] : null, !m && peg ? ['profil/' + this.me.nip, 'Profil Saya', 'user'] : null, m ? ['duk', 'DUK', 'list'] : null,
        ['pengingat', 'Pengingat Tenggat', 'alarm'], ['arsip', 'Arsip Dokumen', 'folder']].filter(Boolean) },
      { g: 'Layanan', it: [peg ? ['cuti', 'Cuti & Izin', 'calcheck'] : null, m || atasan ? ['persetujuan', 'Persetujuan', 'approve', 'tugas'] : null].filter(Boolean) },
      admin ? { g: 'Komunikasi', it: [['wa', 'WhatsApp & Notifikasi', 'wa'], ['crm', 'CRM Kontak', 'contact']] } : null,
      { g: 'Sistem', it: [m ? ['laporan', 'Laporan', 'chart'] : null, ['pengaturan', 'Pengaturan', 'gear'], admin ? ['audit', 'Log Audit', 'history'] : null].filter(Boolean) }
    ].filter(x => x && x.it.length);
  },
  shell() {
    if (!this.me) return;
    const me = this.me, adaRail = innerWidth >= 1024;
    $('#root').innerHTML =
      '<div class="app ' + (this.sbMini ? 'sb-mini' : '') + '" id="app">' +
      '<aside class="sb" id="sb"><div class="sb-logo"><span class="logo-mark">' + ic('bank') + '</span><div><b>SIMPEG Sulsel</b><small>ATR/BPN Sulawesi Selatan</small></div></div><nav aria-label="Navigasi utama" id="nav"></nav>' +
      '<div class="sb-help"><b>Butuh Bantuan?</b><a href="#/bantuan">Buka panduan penggunaan</a></div></aside>' +
      '<div class="mainc"><header class="hd">' +
      '<button class="ib plain" id="b-sb" aria-label="Buka/tutup menu">' + ic(innerWidth < 768 ? 'menu' : 'panel') + '</button><span class="sep"></span>' +
      '<button class="unit-sel" id="b-unit" ' + (me.cakupan === 'ALL' ? '' : 'disabled') + '><span class="bdg">' + (me.cakupan === 'ALL' && !this.unit ? 'ALL' : 'BPN') + '</span><span><small>Unit Kerja</small><b id="unit-nm">' + e(this.unitLabel()) + '</b></span>' + (me.cakupan === 'ALL' ? ic('updown', 's') : '') + '</button>' +
      '<span class="sep"></span><div class="hd-search"><button id="b-cari" aria-label="Cari">' + ic('search') + '<span class="lbl">Cari pegawai, NIP, atau menu…</span><kbd>Ctrl K</kbd></button></div>' +
      '<button class="plus-btn" id="b-plus" aria-label="Aksi cepat">' + ic('plus') + '</button>' +
      '<button class="ib plain rail-hd" id="b-tugas2" aria-label="Tugas">' + ic('task') + '</button>' +
      '<button class="ib plain" id="b-bell" aria-label="Notifikasi">' + ic('bell') + '<span id="bell-n"></span></button>' +
      '<button class="me-btn" id="b-me" aria-label="Menu akun">' + av(me.nip, me.namaSingkat || me.nama, me.fotoVer) + '</button></header>' +
      '<main class="content" id="page" tabindex="-1"></main></div>' +
      '<aside class="rail" aria-label="Pintasan"><button id="r-tugas"><span class="ci blue">' + ic('task') + '</span>Tugas</button><button id="r-cat"><span class="ci orange">' + ic('edit') + '</span>Catatan</button>' +
      '<button id="r-fld"><span class="ci green">' + ic('folder') + '</span>Folder</button><button id="r-plus" title="Pasang aplikasi di perangkat"><span class="ci gray">' + ic('plus') + '</span></button></aside></div>' +
      '<nav class="bnav" id="bnav"></nav>';
    this.renderNav(); this.badge(); Foto.hydrate($('#app'));
    $('#b-sb').onclick = () => { if (innerWidth < 768) this.toggleSb(); else { this.sbMini = !this.sbMini; localStorage.setItem('simpeg.sbmini', this.sbMini ? '1' : '0'); $('#app').classList.toggle('sb-mini', this.sbMini); } };
    $('#b-unit').onclick = ev => this.pilihUnit(ev.currentTarget);
    $('#b-cari').onclick = () => this.cari();
    $('#b-plus').onclick = ev => this.aksiCepat(ev.currentTarget);
    $('#b-bell').onclick = () => { location.hash = '#/notifikasi'; };
    $('#b-me').onclick = ev => this.menuAkun(ev.currentTarget);
    $('#r-tugas').onclick = $('#b-tugas2').onclick = () => Rail.tugas();
    $('#r-cat').onclick = () => Rail.catatan();
    $('#r-fld').onclick = () => Rail.folder();
    $('#r-plus').onclick = () => this.pasang();
    if (!this._kb) { this._kb = true; addEventListener('keydown', ev => { if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k' && this.me) { ev.preventDefault(); this.cari(); } }); }
    if (!adaRail) $('#app').classList.add('no-rail');
  },
  unitLabel() { const me = this.me; if (me.cakupan === 'ALL') return this.unit ? this.unitNama(this.unit) : 'Semua Unit (Kanwil & Kantah)'; return this.unitNama(me.cakupan || me.unit); },
  renderNav() {
    const cur = (location.hash.replace(/^#\//, '').split('?')[0] || 'dashboard');
    const aktif = id => cur === id || cur.indexOf(id + '/') === 0 || (id === 'pegawai' && /^profil\//.test(cur) && this.manajer);
    $('#nav').innerHTML = this.menu().map(g => (g.g ? '<div class="sb-lbl">' + e(g.g) + '</div>' : '') +
      g.it.map(x => '<a href="#/' + x[0] + '" class="' + (aktif(x[0]) ? 'on' : '') + '" title="' + e(x[1]) + '">' + ic(x[2]) + '<span>' + e(x[1]) + '</span>' + (x[3] ? '<b class="cnt" data-badge="' + x[3] + '" hidden></b>' : '') + '</a>').join('')).join('');
    $('#nav').onclick = ev => { if (ev.target.closest('a') && innerWidth < 768) this.toggleSb(false); };
    const bn = [['dashboard', 'Beranda', 'home'], this.pegawaiTerhubung ? ['cuti', 'Cuti', 'calcheck'] : ['pengingat', 'Tenggat', 'alarm'], this.manajer ? ['pegawai', 'Pegawai', 'users'] : ['profil/' + this.me.nip, 'Profil', 'user'], ['notifikasi', 'Notifikasi', 'bell']];
    $('#bnav').innerHTML = bn.map(x => '<a href="#/' + x[0] + '" class="' + (aktif(x[0]) ? 'on' : '') + '"><span class="ic2">' + ic(x[2]) + '</span>' + x[1] + (x[0] === 'notifikasi' ? '<span class="num" data-badge="notif" hidden></span>' : '') + '</a>').join('');
  },
  badge() {
    $$('[data-badge]').forEach(el => { const n = el.dataset.badge === 'notif' ? this.notif : this.tugas; el.textContent = n > 99 ? '99+' : n; el.hidden = !n; });
    const bn = $('#bell-n'); if (bn) bn.innerHTML = this.notif ? '<span class="dot"></span>' : '';
  },
  toggleSb(on) {
    const sb = $('#sb'); const buka = on === undefined ? !sb.classList.contains('open') : on;
    sb.classList.toggle('open', buka);
    let bd = $('#sb-bd'); if (buka && !bd) { bd = document.createElement('div'); bd.className = 'backdrop'; bd.id = 'sb-bd'; bd.style.zIndex = 90; bd.onclick = () => this.toggleSb(false); document.body.appendChild(bd); }
    if (!buka && bd) bd.remove();
  },
  pilihUnit(btn) {
    if (this.me.cakupan !== 'ALL') return;
    const set = k => { this.unit = k; localStorage.setItem('simpeg.unit', k); $('#unit-nm').textContent = this.unitLabel(); $('.unit-sel .bdg').textContent = k ? 'BPN' : 'ALL'; this.go(true); };
    Menu.open(btn, [{ h: 'Pilih unit kerja' }, { t: 'Semua Unit (Kanwil & Kantah)', ic: 'grid', fn: () => set('') }, '-'].concat(this.units().map(u => ({ t: u.Nama_Unit, ic: 'building', fn: () => set(u.Kode_Unit) }))));
    if (Menu.el) { Menu.el.style.maxHeight = '70vh'; Menu.el.style.overflowY = 'auto'; Menu.el.style.left = btn.getBoundingClientRect().left + 'px'; }
  },
  aksiCepat(btn) {
    const it = [];
    if (this.is('ADMIN')) it.push({ t: 'Tambah Pegawai', ic: 'users', fn: () => PegForm.buka() });
    if (this.pegawaiTerhubung) it.push({ t: 'Ajukan Cuti', ic: 'calcheck', fn: () => { location.hash = '#/cuti'; setTimeout(() => CutiForm.buka(), 60); } });
    it.push({ t: 'Unggah Dokumen', ic: 'upload', fn: () => DokForm.buka(this.pegawaiTerhubung ? this.me.nip : '') });
    if (this.is('ADMIN')) it.push('-', { t: 'Impor Data Excel', ic: 'file', fn: () => { location.hash = '#/pengaturan/impor'; } }, { t: 'Kirim Blast WhatsApp', ic: 'wa', fn: () => { location.hash = '#/wa'; } });
    Menu.open(btn, it);
  },
  menuAkun(btn) {
    const it = [{ h: (this.me.nama || '') + ' · ' + this.me.peran.map(p => this.peranLabel[p] || p).join(', ') }];
    if (this.pegawaiTerhubung) it.push({ t: 'Profil Saya', ic: 'user', fn: () => { location.hash = '#/profil/' + this.me.nip; } });
    it.push({ t: 'Ganti Kata Sandi', ic: 'key', fn: () => { location.hash = '#/pengaturan/keamanan'; } });
    if (this.installEv) it.push({ t: 'Pasang Aplikasi', ic: 'phone2', fn: () => this.pasang() });
    it.push('-', { t: 'Keluar', ic: 'logout', bahaya: true, fn: () => this.keluar() });
    Menu.open(btn, it);
  },
  async pasang() {
    if (this.installEv) { this.installEv.prompt(); const r = await this.installEv.userChoice; if (r.outcome === 'accepted') toast('Aplikasi dipasang.'); this.installEv = null; return; }
    modal('<h2>Pasang di perangkat</h2><p class="muted">Android (Chrome): menu ⋮ → <b>Instal aplikasi</b>.<br>iPhone (Safari): tombol Bagikan → <b>Tambahkan ke Layar Utama</b>.<br>Laptop (Chrome/Edge): ikon pasang di kolom alamat.</p><div class="mf"><button class="btn pri" data-close>Mengerti</button></div>');
  },
  cari() {
    const daftarMenu = this.menu().flatMap(g => g.it).map(x => ({ t: x[1], h: '#/' + x[0], ic: x[2] }));
    const peg = API.ambilCache('peg.list', {});
    const rows = peg ? peg.d.r.map(r => { const o = {}; peg.d.h.forEach((k, i) => o[k] = r[i]); return o; }) : [];
    const m = Layer.open('<div class="search"><input class="inp" id="ck-in" placeholder="Ketik nama, NIP, jabatan, atau menu…" autocomplete="off">' + ic('search') + '</div><div class="res" id="ck-res"></div>', 'cmdk');
    let sel = 0, hasil = [];
    const tampil = q => {
      q = q.toLowerCase().trim();
      const mm = daftarMenu.filter(x => !q || x.t.toLowerCase().includes(q)).slice(0, q ? 5 : 8).map(x => ({ html: '<span class="ci gray" style="width:32px;height:32px;border-radius:8px;display:grid;place-items:center;background:var(--panel)">' + ic(x.ic, 's') + '</span><div class="grow"><b>' + e(x.t) + '</b><div class="xs muted">Menu</div></div>', h: x.h }));
      const pp = q.length < 2 ? [] : rows.filter(p => (p.NIP + ' ' + p.Nama + ' ' + p.Jabatan).toLowerCase().includes(q)).slice(0, 12)
        .map(p => ({ html: av(p.NIP, p.Nama, p.Foto_Ver, 's') + '<div class="grow"><b>' + e(namaL(p)) + '</b><div class="xs muted">' + e(p.NIP) + ' · ' + e(p.Jabatan || '') + ' · ' + e(this.unitNama(p.Kode_Unit)) + '</div></div>', h: '#/profil/' + p.NIP }));
      hasil = pp.concat(mm); sel = 0;
      $('#ck-res', m.el).innerHTML = hasil.length ? hasil.map((x, i) => '<button data-i="' + i + '" class="' + (i === 0 ? 'on' : '') + '">' + x.html + '</button>').join('') : '<div class="empty small">Tidak ditemukan.</div>';
      Foto.hydrate(m.el);
    };
    const pilih = i => { const x = hasil[i]; if (x) { Layer.close(m); location.hash = x.h; } };
    const inp = $('#ck-in', m.el); inp.oninput = () => tampil(inp.value);
    inp.onkeydown = ev => {
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); sel = Math.max(0, Math.min(hasil.length - 1, sel + (ev.key === 'ArrowDown' ? 1 : -1))); $$('#ck-res button', m.el).forEach((b, i) => b.classList.toggle('on', i === sel)); }
      if (ev.key === 'Enter') pilih(sel);
    };
    $('#ck-res', m.el).onclick = ev => { const b = ev.target.closest('button[data-i]'); if (b) pilih(Number(b.dataset.i)); };
    tampil(''); setTimeout(() => inp.focus(), 20);
    if (!peg && this.manajer) API.get('peg.list', {}).then(() => { }).catch(() => { });
  },

  /* ---------- Router ---------- */
  parse() {
    const h = location.hash.replace(/^#\/?/, '') || 'dashboard', [path, qs] = h.split('?'), parts = path.split('/');
    const q = {}; (qs || '').split('&').filter(Boolean).forEach(p => { const [k, v] = p.split('='); q[decodeURIComponent(k)] = decodeURIComponent(v || ''); });
    return { name: parts[0], params: parts.slice(1), q };
  },
  go(ulang) {
    const r = this.parse();
    if (r.name === 'verifikasi') { API.stopWatch(); return Pages.verifikasi.render($('#root'), r.params, r.q); }
    if (!API.token) return this.halamanLogin();
    if (!this.me) return;
    if (!$('#page')) this.shell();
    const pg = Pages[r.name] || Pages.dashboard;
    if (pg.boleh && !pg.boleh()) { location.hash = '#/dashboard'; return; }
    API.stopWatch('pg:'); Menu.close(); Layer.closeAll();
    this.route = r; this.renderNav();
    const el = $('#page'); el.innerHTML = '';
    document.title = (pg.judul || 'SIMPEG') + ' — SIMPEG Sulsel';
    if (!ulang) window.scrollTo(0, 0);
    try { pg.render(el, r.params, r.q); } catch (er) { console.error(er); el.innerHTML = kosong('Terjadi kesalahan tampilan', er.message); }
    if (innerWidth < 768) this.toggleSb(false);
  }
};
window.App = App;

/* ---------- Rail kanan: Tugas, Catatan, Folder ---------- */
const Rail = {
  async tugas() {
    const isi = d => (d.tugas || []).length ? d.tugas.map(t => '<a class="li" href="' + e(t.link) + '" data-close style="margin-bottom:8px">' + ic(t.penting ? 'alert' : 'task', 's') + '<div class="grow"><b>' + e(t.judul) + '</b></div>' + ic('right', 's') + '</a>').join('') : kosong('Tidak ada tugas', 'Semua pekerjaan sudah beres.');
    const c = API.ambilCache('tugas.list', {});
    const m = drawer('Tugas', 'Pekerjaan yang menunggu Anda', '<div id="tg-isi">' + (c ? isi(c.d) : skel(4)) + '</div>');
    const d = await API.get('tugas.list', {}, { maxAge: 0 }).catch(() => null);
    if (d && $('#tg-isi', m.el)) { App.setTugas(d); $('#tg-isi', m.el).innerHTML = isi(d); $$('[data-close]', m.el).forEach(a => a.onclick = () => Layer.close(m)); }
    $$('#tg-isi [data-close]', m.el).forEach(a => a.onclick = () => Layer.close(m));
  },
  async catatan() {
    const m = drawer('Catatan', 'Catatan pribadi Anda (hanya Anda yang dapat melihat)', '<form id="ct-f" class="stack-s"><textarea class="ta" name="isi" placeholder="Tulis catatan…" style="min-height:80px"></textarea><div class="flex" style="justify-content:flex-end"><button class="btn pri sm">' + ic('plus', 's') + 'Simpan Catatan</button></div></form><div id="ct-list" class="stack-s" style="margin-top:16px">' + skel(3) + '</div>');
    const muat = async () => {
      const d = await API.get('catatan.list', {}, { maxAge: 0 }).catch(() => []);
      $('#ct-list', m.el).innerHTML = d.length ? d.map(c => '<div class="notice yl" style="align-items:flex-start"><div class="grow" style="white-space:pre-wrap">' + e(c.Isi) + '<div class="xs muted" style="margin-top:6px">' + relatif(c.Diubah_Pada) + '</div></div><button class="x-btn" data-del="' + e(c.ID) + '" aria-label="Hapus">' + ic('trash', 's') + '</button></div>').join('') : kosong('Belum ada catatan');
    };
    $('#ct-f', m.el).onsubmit = async ev => { ev.preventDefault(); const isi = $('[name=isi]', m.el).value.trim(); if (!isi) return; const r = await API.write('catatan.save', { isi }); if (r.success) { $('[name=isi]', m.el).value = ''; muat(); } };
    $('#ct-list', m.el).onclick = async ev => { const b = ev.target.closest('[data-del]'); if (!b) return; const r = await API.write('catatan.del', { id: b.dataset.del }); if (r.success) muat(); };
    muat();
  },
  async folder() {
    const isi = d => (d.folder || []).length ? d.folder.map(f => '<a class="li" href="#/arsip?jenis=' + encodeURIComponent(f.nama) + '" style="margin-bottom:8px">' + ic('folder', 's') + '<div class="grow"><b>' + e(f.nama) + '</b></div><span class="muted small">' + f.jumlah + '</span></a>').join('') : kosong('Belum ada dokumen');
    const c = API.ambilCache('tugas.list', {});
    const m = drawer('Folder', 'Arsip dokumen per jenis', '<div id="fd-isi">' + (c ? isi(c.d) : skel(4)) + '</div><a class="btn block" href="#/arsip" style="margin-top:12px">Buka Arsip Dokumen</a>');
    $$('a', m.el).forEach(a => a.addEventListener('click', () => Layer.close(m)));
    const d = await API.get('tugas.list', {}).catch(() => null);
    if (d && $('#fd-isi', m.el)) { $('#fd-isi', m.el).innerHTML = isi(d); $$('#fd-isi a', m.el).forEach(a => a.addEventListener('click', () => Layer.close(m))); }
  }
};
window.Rail = Rail;

document.addEventListener('DOMContentLoaded', () => App.start());
let _lebar = innerWidth;
addEventListener('resize', debounce(() => { const a = _lebar >= 1024, b = innerWidth >= 1024, c = _lebar >= 768, d = innerWidth >= 768; _lebar = innerWidth; if (App.me && (a !== b || c !== d)) { App.shell(); App.go(true); } }, 200));
