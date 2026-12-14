/* WhatsApp & Notifikasi (Blast · Antrean · Konfigurasi) dan CRM Kontak. */
'use strict';
(function () {
  const P = window.Pages || (window.Pages = {});
  const badgeWA = s => s === 'Terdaftar' ? '<span class="wa-badge ya">✓ WA</span>' : s === 'Tidak Terdaftar' ? '<span class="wa-badge tidak">✕ bukan WA</span>' : '<span class="wa-badge belum">? belum dicek</span>';

  P.wa = {
    judul: 'WhatsApp & Notifikasi',
    boleh: () => App.is('ADMIN'),
    render(el, params) {
      let tab = params[0] || 'blast';
      el.innerHTML = '<div class="page-h"><div><h1>WhatsApp & Notifikasi</h1><p>Kirim pesan massal per batch, pantau antrean pengiriman, dan atur notifikasi otomatis WhatsApp (Fonnte) & Email.</p></div></div><div class="tabs-card"><div class="tabs" id="wa-tabs"></div></div><div id="wa-isi"></div>';
      const tabs = [['blast', '📣 Blast WhatsApp'], ['antrean', '📬 Antrean & Riwayat']].concat(App.is('SA') ? [['konfig', '⚙️ Konfigurasi']] : []);
      const buka = () => { API.stopWatch('pg:wa'); $('#wa-tabs', el).innerHTML = tabs.map(t => '<button data-t="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '">' + t[1] + '</button>').join(''); ({ blast: tabBlast, antrean: tabAntrean, konfig: tabKonfig }[tab] || tabBlast)($('#wa-isi', el)); };
      $('#wa-tabs', el).onclick = ev => { const b = ev.target.closest('[data-t]'); if (b) { tab = b.dataset.t; history.replaceState(null, '', '#/wa/' + tab); buka(); } };
      buka();
    }
  };

  /* ---------- Tab Blast ---------- */
  function tabBlast(box) {
    const st = { rows: [], ring: null, hanyaWA: false, ukuran: Number(App.setting.WA_BATCH_DEFAULT || 20) || 20, aktif: null, auto: false, t: null };
    const preset = JSON.parse(sessionStorage.getItem('simpeg.blast') || 'null'); sessionStorage.removeItem('simpeg.blast');
    box.innerHTML = '<div class="grid g2" style="align-items:start"><div class="card pad"><div class="card-h"><h3>1. Pilih Sasaran</h3></div><div class="stack">' +
      '<div class="form-grid">' + fld('Sumber', '<select class="sel" id="bl-src">' + opsi([['crm', 'CRM Kontak (semua pegawai)'], ['manual', 'Tempel manual']], 'crm') + '</select>') +
      fld('Status kepegawaian', '<select class="sel" id="bl-seg">' + opsi(['PNS', 'CPNS', 'PPPK', 'Kontak Luar'], '', 'Semua') + '</select>') +
      (App.me.cakupan === 'ALL' ? fld('Unit kerja', '<select class="sel" id="bl-unit">' + opsi(App.units().map(u => [u.Kode_Unit, u.Nama_Unit]), App.unitAktif(), 'Semua unit') + '</select>', { full: true }) : '') + '</div>' +
      '<textarea class="ta hide" id="bl-man" placeholder="Satu nomor per baris, format: 08123456789|Nama"></textarea>' +
      '<div class="flex wrap"><button class="btn" id="bl-load">' + ic('users', 's') + 'Muat Penerima</button><button class="btn" id="bl-cek">' + ic('phone2', 's') + 'Deteksi Nomor WA</button><span class="small muted" id="bl-prog"></span></div>' +
      '<div id="bl-ring"></div><label class="flex small"><input type="checkbox" class="cbx" id="bl-wa"> Kirim hanya ke nomor terdeteksi WhatsApp</label><div id="bl-tbl"></div></div></div>' +
      '<div class="stack"><div class="card pad"><div class="card-h"><h3>2. Tulis Pesan</h3></div><div class="stack">' + fld('Judul internal', '<input class="inp" id="bl-judul" placeholder="mis. Undangan rapat koordinasi">') +
      '<div class="flex wrap">' + ['{nama}', '{institusi}', '{link}'].map(v => '<button class="btn xs" data-v="' + v + '">' + v + '</button>').join('') + '</div>' +
      '<textarea class="ta" id="bl-pesan" style="min-height:140px" placeholder="Yth. {nama},&#10;…">Yth. {nama},\n\n\n— {institusi}</textarea>' +
      '<div class="wa-preview"><div class="wa-bubble" id="bl-prev"></div></div></div></div>' +
      '<div class="card pad"><div class="card-h"><h3>3. Ukuran Batch & Jeda</h3></div><div class="flex wrap" style="gap:16px"><div class="seg" id="bl-seg2">' + [10, 20, 50].map(n => '<button data-n="' + n + '" class="' + (n === st.ukuran ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' +
      '<div class="flex"><span class="small">Jeda</span><input class="inp sm" id="bl-jeda" style="width:80px" value="' + e(App.setting.WA_JEDA_DETIK || '5-8') + '"><span class="small muted">detik</span></div></div><p class="small muted" id="bl-est"></p>' +
      '<button class="btn pri block" id="bl-go">' + ic('send') + 'Mulai Blast</button><p class="xs muted">Tips anti-blokir: mulai dari batch 10, jeda acak ≥ 5 detik, hindari tautan yang sama ke ratusan orang dalam satu jam.</p></div>' +
      '<div id="bl-aktif"></div></div></div><div class="card pad" style="margin-top:16px"><div class="card-h"><h3>Riwayat Blast</h3><button class="btn sm" id="bl-ref">' + ic('refresh', 's') + 'Segarkan</button></div><div id="bl-riw">' + skel(3) + '</div></div>';
    const valid = () => st.rows.filter(r => r.valid && !r.ganda && !r.optOut && r.pilih !== false && (!st.hanyaWA || r.statusWA === 'Terdaftar'));
    const prev = () => { const r = valid()[0] || { nama: 'Bapak/Ibu' }; $('#bl-prev', box).textContent = $('#bl-pesan', box).value.replace(/\{nama\}/g, r.nama || 'Bapak/Ibu').replace(/\{institusi\}/g, App.setting.NAMA_INSTITUSI || '').replace(/\{link\}/g, App.setting.APP_URL || ''); };
    const est = () => { const n = valid().length, b = Math.ceil(n / st.ukuran), j = String($('#bl-jeda', box).value).split('-').map(Number), rj = j.length > 1 ? (j[0] + j[1]) / 2 : j[0] || 5; $('#bl-est', box).textContent = n + ' penerima → ' + b + ' batch · perkiraan ±' + Math.max(1, Math.ceil(n * rj / 60)) + ' menit'; $('#bl-go', box).innerHTML = ic('send') + 'Mulai Blast (' + n + ' nomor)'; };
    const tabel = () => {
      const r = st.ring;
      $('#bl-ring', box).innerHTML = r ? '<div class="flex wrap">' + [['total', 'gray'], ['valid', 'ok'], ['tidakValid', 'bad'], ['ganda', 'warn'], ['optOut', 'gray'], ['terdaftarWA', 'teal']].map(x => '<span class="pill ' + x[1] + '">' + { total: 'Total', valid: 'Valid', tidakValid: 'Tidak valid', ganda: 'Ganda', optOut: 'Opt-out', terdaftarWA: 'Terdaftar WA' }[x[0]] + ': ' + r[x[0]] + '</span>').join('') + '</div>' : '';
      $('#bl-tbl', box).innerHTML = st.rows.length ? '<div class="tblw" style="max-height:340px;overflow:auto"><table class="tbl"><thead><tr><th><input type="checkbox" class="cbx" id="bl-all" checked></th><th>Nama</th><th>Nomor</th><th>WA</th></tr></thead><tbody>' + st.rows.slice(0, 1000).map((x, i) =>
        '<tr class="' + (!x.valid || x.ganda || x.optOut ? 'redup' : '') + '"><td><input type="checkbox" class="cbx" data-i="' + i + '" ' + (x.pilih !== false && x.valid && !x.ganda && !x.optOut ? 'checked' : '') + ' ' + (!x.valid || x.ganda || x.optOut ? 'disabled' : '') + '></td><td><b class="small">' + e(x.nama || '-') + '</b><div class="xs muted">' + e(x.unit || '') + (x.optOut ? ' · opt-out' : '') + (x.ganda ? ' · ganda' : '') + '</div></td><td class="mono small">' + e(x.hp || '-') + '</td><td>' + badgeWA(x.statusWA) + '</td></tr>').join('') + '</tbody></table></div>' : '';
      est(); prev();
    };
    const muat = async () => {
      const src = $('#bl-src', box).value, b = $('#bl-load', box); sibuk(b, true, 'Memuat…');
      const r = await API.call('wa.audience', { sumber: src, manual: $('#bl-man', box).value, segmen: $('#bl-seg', box).value, unit: ($('#bl-unit', box) || {}).value || '' });
      sibuk(b, false); if (!r.success) return;
      st.rows = r.data.rows; st.ring = r.data.ringkas;
      if (preset) { const set = new Set(preset.map(p => p.nip || p.nama)); st.rows.forEach(x => { x.pilih = set.has(x.ref) || set.has(x.nama); }); }
      tabel();
    };
    $('#bl-src', box).onchange = () => $('#bl-man', box).classList.toggle('hide', $('#bl-src', box).value !== 'manual');
    $('#bl-load', box).onclick = muat;
    $('#bl-cek', box).onclick = async () => {
      const nomor = [...new Set(st.rows.filter(r => r.valid).map(r => r.hp))]; if (!nomor.length) return toast('Muat penerima dulu.', 'warn');
      let hasil = {};
      for (let i = 0; i < nomor.length; i += 50) { $('#bl-prog', box).textContent = 'Mengecek ' + Math.min(i + 50, nomor.length) + '/' + nomor.length; const r = await API.write('wa.validate', { nomor: nomor.slice(i, i + 50) }); if (!r.success) break; Object.assign(hasil, r.data.hasil); }
      $('#bl-prog', box).textContent = ''; st.rows.forEach(r => { if (hasil[r.hp]) r.statusWA = hasil[r.hp]; }); st.ring.terdaftarWA = st.rows.filter(r => r.statusWA === 'Terdaftar').length; tabel();
    };
    $('#bl-wa', box).onchange = ev => { st.hanyaWA = ev.target.checked; est(); };
    $('#bl-seg2', box).onclick = ev => { const b = ev.target.closest('[data-n]'); if (!b) return; st.ukuran = Number(b.dataset.n); $$('#bl-seg2 button', box).forEach(x => x.classList.toggle('on', x === b)); est(); };
    $('#bl-jeda', box).oninput = est; $('#bl-pesan', box).oninput = prev;
    box.addEventListener('click', ev => { const v = ev.target.closest('[data-v]'); if (v) { const t = $('#bl-pesan', box), p = t.selectionStart; t.value = t.value.slice(0, p) + v.dataset.v + t.value.slice(t.selectionEnd); t.focus(); prev(); } });
    box.addEventListener('change', ev => {
      if (ev.target.id === 'bl-all') { st.rows.forEach(r => { if (r.valid && !r.ganda && !r.optOut) r.pilih = ev.target.checked; }); tabel(); }
      if (ev.target.dataset.i !== undefined) { st.rows[ev.target.dataset.i].pilih = ev.target.checked; est(); }
    });
    $('#bl-go', box).onclick = async () => {
      const pen = valid(); if (!pen.length) return toast('Belum ada penerima valid.', 'warn');
      const pesan = $('#bl-pesan', box).value.trim(); if (pesan.length < 5) return toast('Tulis isi pesan.', 'warn');
      if (!await konfirmasi('Mulai blast ke ' + pen.length + ' nomor?', 'Pesan dikirim bertahap ' + st.ukuran + ' nomor per batch. Server tetap mengirim 1 batch per menit walau halaman ditutup.', { ok: 'Mulai Blast' })) return;
      const r = await API.write('wa.blastCreate', { judul: $('#bl-judul', box).value || 'Blast ' + today(), pesan, ukuranBatch: st.ukuran, jeda: $('#bl-jeda', box).value, sasaran: $('#bl-seg', box).value || 'Semua', penerima: pen.map(x => ({ hp: x.hp, nama: x.nama, id: x.id })) });
      if (r.success) { toast(r.message); st.aktif = { blastId: r.data.blastId, total: r.data.total, terkirim: 0, gagal: 0, sisa: r.data.total, status: 'Berjalan' }; kartuAktif(); riwayat(); }
    };
    const kartuAktif = () => {
      const a = st.aktif, b = $('#bl-aktif', box); if (!a || !b) return;
      const p = a.total ? Math.round((a.terkirim + a.gagal) / a.total * 100) : 0;
      b.innerHTML = '<div class="card pad"><div class="card-h"><h3>Blast Berjalan</h3>' + (a.status === 'Berjalan' ? '<span class="pill wait">Berjalan</span>' : '<span class="pill ok">' + e(a.status) + '</span>') + '</div><div class="prog ok"><i style="width:' + p + '%"></i></div><div class="flex wrap small" style="margin:10px 0"><span>Terkirim <b>' + a.terkirim + '</b></span><span>Gagal <b>' + a.gagal + '</b></span><span>Sisa <b>' + a.sisa + '</b></span></div>' +
        (a.status === 'Berjalan' ? '<div class="flex wrap"><button class="btn pri sm" id="ba-next">▶ Kirim Batch Berikutnya Sekarang</button><label class="flex small"><span class="switch"><input type="checkbox" id="ba-auto" ' + (st.auto ? 'checked' : '') + '><span></span></span>Otomatis <span id="ba-cd" class="muted"></span></label><button class="btn danger sm" id="ba-stop">⏹ Hentikan</button></div><p class="xs muted">Server tetap mengirim 1 batch/menit walau halaman ditutup.</p>' : '') + '</div>';
      const nx = $('#ba-next', b); if (nx) nx.onclick = () => proses();
      const stp = $('#ba-stop', b); if (stp) stp.onclick = async () => { if (await konfirmasi('Hentikan blast?', 'Pesan yang belum terkirim dibatalkan.', { ok: 'Hentikan', bahaya: true })) { const r = await API.write('wa.blastStop', { blastId: a.blastId }); if (r.success) { toast(r.message); a.status = 'Dihentikan'; st.auto = false; kartuAktif(); riwayat(); } } };
      const au = $('#ba-auto', b); if (au) au.onchange = () => { st.auto = au.checked; if (st.auto) jadwal(); };
    };
    const proses = async () => {
      const a = st.aktif; if (!a || a.status !== 'Berjalan') return;
      const nx = $('#ba-next', box); sibuk(nx, true, 'Mengirim…');
      const r = await API.call('wa.blastProcess', { blastId: a.blastId }, { timeout: 90000 });
      if (r.success) Object.assign(a, r.data); kartuAktif(); riwayat();
      if (st.auto && a.status === 'Berjalan') jadwal();
    };
    const jadwal = () => {
      clearInterval(st.t); const j = String($('#bl-jeda', box).value).split('-').map(Number), rj = j.length > 1 ? (j[0] + j[1]) / 2 : j[0] || 5;
      let s = Math.max(30, Math.round(st.ukuran * rj));
      st.t = setInterval(() => { if (!document.body.contains(box) || !st.auto) return clearInterval(st.t); s--; const cd = $('#ba-cd', box); if (cd) cd.textContent = '(' + s + ' dtk)'; if (s <= 0) { clearInterval(st.t); proses(); } }, 1000);
    };
    const riwayat = async () => {
      const r = await API.call('wa.blastList', {}, { silent: true }); if (!r.success) return;
      $('#bl-riw', box).innerHTML = r.data.length ? '<div class="tblw"><table class="tbl cardify"><thead><tr><th>Judul</th><th>Sasaran</th><th>Batch · Jeda</th><th>Progres</th><th>Status</th><th></th></tr></thead><tbody>' + r.data.map(b =>
        '<tr><td><b>' + e(b.Judul) + '</b><div class="xs muted">' + tglJam(b.Tanggal) + '</div></td><td class="small">' + e(b.Sasaran) + '</td><td class="small">' + e(b.UkuranBatch) + ' · ' + e(b.JedaDetik) + ' dtk</td><td style="min-width:140px"><div class="prog ok"><i style="width:' + b.persen + '%"></i></div><div class="xs muted">' + b.Terkirim + ' terkirim · ' + b.Gagal + ' gagal · ' + b.sisa + ' sisa</div></td><td><span class="pill ' + (b.Status === 'Selesai' ? 'ok' : b.Status === 'Berjalan' ? 'wait' : 'gray') + '">' + e(b.Status) + '</span></td><td class="right">' + (b.Status === 'Berjalan' ? '<button class="btn sm" data-pantau="' + b.BlastID + '">Pantau</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>' : kosong('Belum ada blast');
      $$('[data-pantau]', box).forEach(x => x.onclick = () => { const b = r.data.find(y => y.BlastID === x.dataset.pantau); st.aktif = { blastId: b.BlastID, total: Number(b.Total), terkirim: Number(b.Terkirim), gagal: Number(b.Gagal), sisa: b.sisa, status: b.Status }; kartuAktif(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    };
    $('#bl-ref', box).onclick = riwayat; prev(); riwayat();
    if (preset) { toast(preset.length + ' pegawai terpilih dari Data Pegawai. Klik Muat Penerima.', 'info'); muat(); }
  }

  /* ---------- Tab Antrean ---------- */
  function tabAntrean(box) {
    const f = { status: '', kanal: '' };
    box.innerHTML = '<div id="aq-kpi" class="grid g4 keep2" style="margin-bottom:16px">' + skel(4, 'sk-card" style="height:90px') + '</div><div class="card pad"><div class="flex wrap" style="margin-bottom:12px"><select class="sel sm" id="aq-s" style="width:160px">' + opsi(['Antri', 'Terkirim', 'Gagal', 'Batal'], '', 'Semua status') + '</select><select class="sel sm" id="aq-k" style="width:140px">' + opsi(['WA', 'EMAIL'], '', 'Semua kanal') + '</select><span class="grow"></span><button class="btn sm" id="aq-now">' + ic('zap', 's') + 'Proses Sekarang</button>' + (App.is('SA') ? '<button class="btn sm" id="aq-retry">' + ic('refresh', 's') + 'Ulangi yang Gagal</button>' : '') + '</div><div id="aq-isi">' + skel(6) + '</div></div>';
    const muat = async () => {
      const r = await API.call('notif.queue', f); if (!r.success) return;
      const k = r.data.ringkas;
      $('#aq-kpi', box).innerHTML = [['Menunggu', k.Antri, 'yl', 'clock'], ['Terkirim', k.Terkirim, 'teal', 'okc'], ['Gagal', k.Gagal, 'red', 'xc'], ['Dibatalkan', k.Batal, 'gray', 'ban']].map(x => '<div class="card stat"><div class="top"><span>' + x[0] + '</span><span class="ic ' + x[2] + '">' + ic(x[3], 's') + '</span></div><div class="v">' + num(x[1] || 0) + '</div></div>').join('');
      $('#aq-isi', box).innerHTML = r.data.rows.length ? '<div class="tblw" style="max-height:560px;overflow:auto"><table class="tbl cardify"><thead><tr><th>Waktu</th><th>Kanal</th><th>Tujuan</th><th>Event</th><th>Pesan</th><th>Status</th></tr></thead><tbody>' + r.data.rows.map(x =>
        '<tr><td class="small nowrap">' + tglJam(x.DikirimPada || x.DibuatPada) + '</td><td><span class="pill ' + (x.Kanal === 'WA' ? 'ok' : 'info') + '">' + e(x.Kanal) + '</span></td><td class="small mono">' + e(x.Tujuan) + '<div class="xs muted" style="font-family:var(--f)">' + e(x.NamaPenerima || '') + '</div></td><td class="xs">' + e(x.Event) + '</td><td class="small" style="max-width:280px">' + e(x.Pesan) + '</td><td><span class="pill ' + ({ Terkirim: 'ok', Antri: 'wait', Gagal: 'bad', Batal: 'gray' }[x.Status] || 'gray') + '">' + e(x.Status) + '</span>' + (x.Respon && x.Status !== 'Terkirim' ? '<div class="xs muted">' + e(x.Respon) + '</div>' : '') + '</td></tr>').join('') + '</tbody></table></div>' : kosong('Antrean kosong');
    };
    $('#aq-s', box).onchange = ev => { f.status = ev.target.value; muat(); }; $('#aq-k', box).onchange = ev => { f.kanal = ev.target.value; muat(); };
    $('#aq-now', box).onclick = async () => { const r = await API.call('notif.processNow', {}, { timeout: 90000 }); if (r.success) { toast(r.message); muat(); } };
    const rt = $('#aq-retry', box); if (rt) rt.onclick = async () => { const r = await API.write('notif.retry', {}); if (r.success) { toast(r.message); muat(); } };
    muat();
  }

  /* ---------- Tab Konfigurasi ---------- */
  function tabKonfig(box) {
    box.innerHTML = '<div class="card pad">' + skel(6) + '</div>';
    API.call('notif.config', {}).then(r => {
      if (!r.success) return;
      const c = r.data, M = JSON.parse(JSON.stringify(c.matriks)), buka = {};
      const gambar = () => {
        box.innerHTML = '<div class="grid g2" style="margin-bottom:16px;align-items:start"><div class="card pad"><div class="flex between" style="margin-bottom:14px"><div><h3 style="margin:0">WhatsApp (Fonnte)</h3><p class="small muted" style="margin:2px 0 0">Notifikasi ' + (c.waAktif ? '<b style="color:var(--ok)">AKTIF</b>' : '<b>NONAKTIF</b>') + '</p></div><label class="switch"><input type="checkbox" id="kf-wa" ' + (c.waAktif ? 'checked' : '') + '><span></span></label></div><div class="stack">' +
          fld('Token Fonnte', '<input class="inp" type="password" id="kf-tok" autocomplete="off" placeholder="' + e(c.tokenAda ? c.token : 'Tempel token dari fonnte.com → Device') + '">', { hint: 'Disimpan di Script Properties server, tidak pernah ditampilkan utuh.' }) +
          '<div class="flex wrap"><button class="btn sm" id="kf-dev">' + ic('phone2', 's') + 'Cek Perangkat</button><input class="inp sm" id="kf-tnum" placeholder="08… untuk tes" style="width:150px"><button class="btn sm" id="kf-twa">Kirim Tes WA</button></div><div id="kf-devinfo" class="small"></div>' +
          '<div class="form-grid">' + fld('Batch default', '<div class="seg" id="kf-b">' + [10, 20, 50].map(n => '<button type="button" data-n="' + n + '" class="' + (n === c.batchDefault ? 'on' : '') + '">' + n + '</button>').join('') + '</div>') + fld('Jeda antarpesan (detik)', '<input class="inp" id="kf-jeda" value="' + e(c.jeda) + '">', { hint: 'Contoh: 5 atau 3-8 (acak)' }) + '</div>' +
          '<label class="flex"><span class="switch"><input type="checkbox" id="kf-det" ' + (c.deteksiOtomatis ? 'checked' : '') + '><span></span></span>Deteksi otomatis nomor baru terdaftar WhatsApp</label></div></div>' +
          '<div class="card pad"><div class="flex between" style="margin-bottom:14px"><div><h3 style="margin:0">Email (Gmail)</h3><p class="small muted" style="margin:2px 0 0">Sisa kuota hari ini: <b>' + c.emailSisa + '</b> (akun Gmail biasa ±100/hari)</p></div><label class="switch"><input type="checkbox" id="kf-em" ' + (c.emailAktif ? 'checked' : '') + '><span></span></label></div><div class="stack">' +
          fld('Nama pengirim', '<input class="inp" id="kf-nama" value="' + e(c.namaPengirim) + '">') + '<div class="flex wrap"><input class="inp sm" id="kf-tem" placeholder="email untuk tes" style="width:220px"><button class="btn sm" id="kf-tes">Kirim Tes Email</button></div>' +
          fld('Alamat aplikasi (untuk {link})', '<input class="inp" id="kf-url" value="' + e(c.appUrl) + '" placeholder="https://username.github.io/simpeg">') +
          '<div class="notice ' + (c.trigger ? '' : 'warn') + '">' + ic(c.trigger ? 'okc' : 'alert') + '<div>' + (c.trigger ? 'Trigger pengirim antrean aktif (tiap 1 menit).' : 'Trigger belum aktif. Simpan konfigurasi atau jalankan pasangTrigger() di Apps Script.') + '</div></div></div></div></div>' +
          '<div class="card pad"><div class="card-h"><div><h3>Matriks Notifikasi Otomatis</h3><p>Pilih kejadian yang mengirim WhatsApp dan/atau email. Notifikasi di dalam aplikasi selalu aktif.</p></div></div><div class="tblw"><table class="tbl"><thead><tr><th>Kejadian</th><th class="center">WhatsApp</th><th class="center">Email</th><th></th></tr></thead><tbody>' +
          Object.keys(M).map(k => '<tr><td><b>' + e(M[k].label) + '</b><div class="xs muted mono">' + k + '</div></td><td class="center"><label class="switch"><input type="checkbox" data-m="' + k + '|wa" ' + (M[k].wa ? 'checked' : '') + ' ' + (c.waAktif ? '' : 'disabled') + '><span></span></label></td><td class="center"><label class="switch"><input type="checkbox" data-m="' + k + '|email" ' + (M[k].email ? 'checked' : '') + ' ' + (c.emailAktif ? '' : 'disabled') + '><span></span></label></td><td class="right"><button class="btn xs" data-ed="' + k + '">✎ Ubah</button></td></tr>' +
            (buka[k] ? '<tr class="exp"><td colspan="4"><div class="grid g2"><div class="stack-s">' + fld('Subjek email', '<input class="inp sm" data-f="' + k + '|subjek" value="' + e(M[k].subjek) + '">') + fld('Isi pesan', '<textarea class="ta" data-f="' + k + '|pesan" style="min-height:130px">' + e(M[k].pesan) + '</textarea>') +
              '<div class="xs muted">Variabel: {nama} {institusi} {link} dan variabel kejadian (mis. {jenis} {tanggal} {status} {catatan}).</div><button class="btn xs" data-def="' + k + '">↺ Kembalikan bawaan</button></div><div class="wa-preview"><div class="wa-bubble">' + e(M[k].pesan) + '</div></div></div></td></tr>' : '')).join('') +
          '</tbody></table></div><div class="flex" style="justify-content:flex-end;margin-top:14px"><button class="btn pri" id="kf-save">' + ic('check') + 'Simpan Konfigurasi</button></div></div>';
      };
      gambar();
      let batch = c.batchDefault;
      box.onclick = async ev => {
        const b = ev.target.closest('#kf-b [data-n]'); if (b) { batch = Number(b.dataset.n); $$('#kf-b button', box).forEach(x => x.classList.toggle('on', x === b)); }
        const ed = ev.target.closest('[data-ed]'); if (ed) { buka[ed.dataset.ed] = !buka[ed.dataset.ed]; gambar(); }
        const df = ev.target.closest('[data-def]'); if (df) { const k = df.dataset.def; M[k].pesan = M[k].pesanDefault; M[k].subjek = M[k].subjekDefault; gambar(); }
        if (ev.target.closest('#kf-dev')) { const r = await API.call('wa.device', {}); if (r.success) $('#kf-devinfo', box).innerHTML = '<div class="notice">' + ic('okc') + '<div>Nomor <b>' + e(r.data.nomor) + '</b> · status <b>' + e(r.data.status) + '</b> · paket ' + e(r.data.paket || '-') + ' · kuota ' + e(r.data.kuota || '-') + '</div></div>'; }
        if (ev.target.closest('#kf-twa')) { const r = await API.call('wa.test', { nomor: $('#kf-tnum', box).value }); if (r.success) toast(r.message); }
        if (ev.target.closest('#kf-tes')) { const r = await API.call('email.test', { email: $('#kf-tem', box).value }); if (r.success) toast(r.message); }
        if (ev.target.closest('#kf-save')) {
          const s = ev.target.closest('#kf-save'); sibuk(s, true, 'Menyimpan…');
          const r = await API.write('notif.configSave', { waAktif: $('#kf-wa', box).checked, emailAktif: $('#kf-em', box).checked, token: $('#kf-tok', box).value.trim(), batchDefault: batch, jeda: $('#kf-jeda', box).value.trim(), deteksiOtomatis: $('#kf-det', box).checked, namaPengirim: $('#kf-nama', box).value, appUrl: $('#kf-url', box).value.trim(), matriks: M });
          sibuk(s, false);
          if (r.success) { toast('Konfigurasi notifikasi disimpan.'); Object.assign(c, r.data); $('#kf-tok', box).value = ''; App.setting.NOTIF_WA_AKTIF = c.waAktif ? 'YA' : 'TIDAK'; App.setting.NOTIF_EMAIL_AKTIF = c.emailAktif ? 'YA' : 'TIDAK'; gambar(); }
        }
      };
      box.onchange = ev => {
        const m = ev.target.dataset.m; if (m) { const [k, kanal] = m.split('|'); M[k][kanal] = ev.target.checked; }
        if (ev.target.id === 'kf-wa') c.waAktif = ev.target.checked, gambar();
        if (ev.target.id === 'kf-em') c.emailAktif = ev.target.checked, gambar();
      };
      box.oninput = ev => { const f = ev.target.dataset.f; if (f) { const [k, x] = f.split('|'); M[k][x] = ev.target.value; const pv = ev.target.closest('td') && $('.wa-bubble', ev.target.closest('td')); if (pv && x === 'pesan') pv.textContent = ev.target.value; } };
    });
  }

  /* ---------- CRM Kontak ---------- */
  P.crm = {
    judul: 'CRM Kontak',
    boleh: () => App.is('ADMIN'),
    render(el) {
      const st = { q: '', seg: '', f: '', hal: 1, per: 50, sel: new Set(), data: null };
      el.innerHTML = '<div class="page-h"><div><h1>CRM Kontak</h1><p>Satu layar untuk memantau nama, email, dan WhatsApp seluruh pegawai beserta kontak luar.</p></div><div class="flex wrap"><span class="small muted" id="cr-sync"></span><button class="btn" id="cr-s">' + ic('refresh', 's') + 'Sinkron Sekarang</button><button class="btn" id="cr-i">' + ic('upload', 's') + 'Impor CSV</button>' + (App.is('SA') || App.is('PIMPINAN') ? '<button class="ib" id="cr-x" title="Ekspor">' + ic('dl') + '</button>' : '') + '</div></div>' +
        '<div class="grid g5" id="cr-kpi" style="margin-bottom:16px;grid-template-columns:repeat(6,minmax(0,1fr))">' + skel(6, 'sk-card" style="height:86px') + '</div>' +
        '<div class="card pad-s" style="margin-bottom:12px"><div class="flex wrap"><div class="search grow" style="min-width:200px"><input class="inp sm" id="cr-q" placeholder="Cari nama, email, atau nomor…">' + ic('search', 's') + '</div><div class="chips" id="cr-seg"></div></div></div><div id="cr-bulk"></div><div id="cr-tbl">' + skel(8) + '</div>';
      const filt = () => {
        const q = st.q.toLowerCase();
        return st.data.rows.filter(k => (!st.seg || k.segmen === st.seg) && (!q || (k.nama + ' ' + k.email + ' ' + k.wa + ' ' + k.tag).toLowerCase().includes(q)) &&
          (!st.f || (st.f === 'wa' && k.statusWA === 'Terdaftar') || (st.f === 'email' && k.emailValid === 'YA') || (st.f === 'belum' && k.wa && !k.statusWA) || (st.f === 'opt' && k.optOut) || (st.f === 'dup' && k.duplikat) || (st.f === 'masalah' && k.bermasalah)));
      };
      const tampil = () => {
        const d = st.data, s = d.stats;
        $('#cr-sync', el).textContent = d.syncTerakhir ? 'Sinkron ' + relatif(new Date(d.syncTerakhir + 8 * 3600e3).toISOString().slice(0, 19)) : '';
        $('#cr-kpi', el).innerHTML = [['', 'Total Kontak', s.total], ['wa', 'WA Terverifikasi', s.terdaftarWA], ['email', 'Email Valid', s.emailValid], ['belum', 'Belum Dicek WA', s.belumCek], ['opt', 'Opt-out', s.optOut], ['dup', 'Duplikat', s.duplikat]]
          .map(x => '<button class="card stat" data-f="' + x[0] + '" style="text-align:left;cursor:pointer;' + (st.f === x[0] && x[0] ? 'border-color:var(--yl);box-shadow:0 0 0 2px var(--yl)' : '') + '"><span class="small muted">' + x[1] + '</span><span class="v" style="font-size:24px">' + num(x[2]) + '</span></button>').join('');
        $('#cr-seg', el).innerHTML = '<button class="' + (!st.seg ? 'on' : '') + '" data-seg="" style="height:32px;padding:0 14px">Semua</button>' + Object.keys(s.segmen).map(k => '<button data-seg="' + e(k) + '" class="' + (st.seg === k ? 'on' : '') + '" style="height:32px;padding:0 14px">' + e(k) + ' <span class="n">' + num(s.segmen[k]) + '</span></button>').join('');
        const rows = filt(), n = Math.ceil(rows.length / st.per) || 1; if (st.hal > n) st.hal = n;
        $('#cr-bulk', el).innerHTML = st.sel.size ? '<div class="notice yl" style="margin-bottom:12px;align-items:center"><b style="margin:0">' + st.sel.size + ' dipilih</b><span class="grow"></span><button class="btn sm" data-b="deteksiWA">📱 Deteksi WA</button><button class="btn sm" data-b="tag">🏷 Beri Tag</button><button class="btn sm" data-b="blast">📣 Blast ke Terpilih</button><button class="btn sm" data-b="optout">⛔ Opt-out</button><button class="btn sm" data-b="optin">Opt-in</button><button class="btn sm" data-b="gabung">⧉ Gabungkan</button></div>' : '';
        $('#cr-tbl', el).innerHTML = rows.length ? '<div class="tblw"><table class="tbl cardify"><thead><tr><th><input type="checkbox" class="cbx" id="cr-all"></th><th>Nama</th><th>Email</th><th>WhatsApp</th><th>Tag</th><th>Terakhir dihubungi</th><th class="num">Pesan</th><th></th></tr></thead><tbody>' +
          rows.slice((st.hal - 1) * st.per, st.hal * st.per).map(k => '<tr style="' + (k.bermasalah ? 'background:#FFFDF2' : '') + '"><td><input type="checkbox" class="cbx" data-id="' + k.id + '" ' + (st.sel.has(k.id) ? 'checked' : '') + '></td>' +
            '<td><div class="who">' + av(k.ref, k.nama, '', 's') + '<span><b>' + e(k.nama) + '</b><small>' + e(k.segmen) + (k.unitNama ? ' · ' + e(k.unitNama) : '') + '</small></span></div></td>' +
            '<td class="small">' + (k.email ? e(k.email) + ' ' + (k.emailValid === 'YA' ? '<span style="color:var(--ok)">✓</span>' : '<span style="color:var(--warn)">⚠</span>') : '<span class="muted2">—</span>') + '</td>' +
            '<td class="small"><span class="mono">' + e(k.wa || '—') + '</span> ' + (k.wa ? badgeWA(k.statusWA) + ' <a href="https://wa.me/' + e(k.wa.replace(/^0/, '62')) + '" target="_blank" rel="noopener" title="Buka WhatsApp">' + ic('ext', 's') + '</a>' : '') + (k.optOut ? ' <span class="pill gray">opt-out</span>' : '') + (k.duplikat ? ' <span class="pill warn">ganda</span>' : '') + '</td>' +
            '<td class="small">' + e(k.tag || '') + '</td><td class="small muted">' + (k.terakhir ? relatif(k.terakhir) : '—') + '</td><td class="num">' + k.jumlahPesan + '</td><td><button class="btn xs" data-det="' + k.id + '">Detail</button></td></tr>').join('') + '</tbody></table></div>' + (rows.length > st.per ? pager(rows.length, st.hal, st.per, [50, 100]) : '')
          : '<div class="card">' + kosong('Tidak ada kontak', 'Tekan Sinkron Sekarang untuk menarik data pegawai.') + '</div>';
      };
      API.watch('pg:crm', 'crm.list', {}, d => { st.data = d; tampil(); });
      $('#cr-q', el).oninput = debounce(ev => { st.q = ev.target.value; st.hal = 1; tampil(); }, 300);
      $('#cr-s', el).onclick = async () => { const r = await API.write('crm.sync', {}); if (r.success) toast(r.message); };
      const cx = $('#cr-x', el); if (cx) cx.onclick = async () => { const r = await API.call('crm.export', {}); if (r.success) eksporExcel('CRM Kontak ' + today(), { Kontak: r.data.map(k => ({ Nama: k.nama, Email: k.email, WhatsApp: k.wa, 'Status WA': k.statusWA, Segmen: k.segmen, Unit: k.unitNama, Tag: k.tag, 'Opt-out': k.optOut ? 'YA' : '', 'Jumlah Pesan': k.jumlahPesan })) }); };
      $('#cr-i', el).onclick = () => {
        const m = drawer('Impor Kontak', 'Kontak luar aplikasi (peserta, mitra, dll.)', '<div class="stack"><p class="small muted">Kolom: <b>nama, email, wa, segmen, tag</b>. Baris tanpa WA & email valid dilewati; nomor yang sudah ada tidak digandakan.</p><button class="btn sm" id="ci-t">' + ic('dl', 's') + 'Unduh template</button><input type="file" class="inp" id="ci-f" accept=".csv,.xlsx" style="padding:8px"></div>', '<button class="btn" data-close>Batal</button><button class="btn pri" id="ci-ok">Impor</button>');
        $('#ci-t', m.el).onclick = () => eksporExcel('Template Kontak', { Kontak: [{ nama: 'Contoh Nama', email: 'contoh@mail.com', wa: '081234567890', segmen: 'Mitra', tag: 'seminar-2026' }] });
        $('#ci-ok', m.el).onclick = async () => { const f = $('#ci-f', m.el).files[0]; if (!f) return; const wb = await bacaExcel(f), rows = wb[Object.keys(wb)[0]] || []; const r = await API.write('crm.import', { rows: rows.map(x => { const o = {}; Object.keys(x).forEach(k => o[k.toLowerCase().trim()] = x[k]); return o; }) }); if (r.success) { toast(r.message); Layer.close(m); } };
      };
      el.onclick = async ev => {
        const f = ev.target.closest('[data-f]'); if (f && f.dataset.f !== undefined && f.closest('#cr-kpi')) { st.f = st.f === f.dataset.f ? '' : f.dataset.f; st.hal = 1; return tampil(); }
        const sg = ev.target.closest('[data-seg]'); if (sg) { st.seg = sg.dataset.seg; st.hal = 1; return tampil(); }
        const pg = ev.target.closest('[data-pg]'); if (pg && !pg.disabled) { st.hal = Number(pg.dataset.pg); return tampil(); }
        const dt = ev.target.closest('[data-det]'); if (dt) return detail(dt.dataset.det);
        const b = ev.target.closest('[data-b]'); if (!b) return;
        const ids = Array.from(st.sel), aksi = b.dataset.b;
        if (aksi === 'blast') { sessionStorage.setItem('simpeg.blast', JSON.stringify(st.data.rows.filter(k => st.sel.has(k.id)).map(k => ({ nama: k.nama })))); location.hash = '#/wa'; return; }
        if (aksi === 'deteksiWA') { const nomor = st.data.rows.filter(k => st.sel.has(k.id) && k.wa).map(k => k.wa); for (let i = 0; i < nomor.length; i += 50) { const r = await API.write('wa.validate', { nomor: nomor.slice(i, i + 50) }); if (!r.success) break; } toast('Deteksi selesai.'); st.sel.clear(); return; }
        let nilai = '';
        if (aksi === 'tag') { nilai = await konfirmasi('Beri tag', ids.length + ' kontak terpilih.', { input: 'Nama tag', wajib: true, ok: 'Simpan' }); if (!nilai) return; }
        if (aksi === 'gabung' && !await konfirmasi('Gabungkan ' + ids.length + ' kontak?', 'Kontak pertama menjadi utama; tag & jumlah pesan digabung, kontak lain disembunyikan.', { ok: 'Gabungkan' })) return;
        const r = await API.write('crm.bulk', { ids, aksi, nilai }); if (r.success) { toast(r.message); st.sel.clear(); }
      };
      el.onchange = ev => {
        if (ev.target.id === 'cr-all') { filt().slice((st.hal - 1) * st.per, st.hal * st.per).forEach(k => ev.target.checked ? st.sel.add(k.id) : st.sel.delete(k.id)); tampil(); }
        if (ev.target.dataset.id) { ev.target.checked ? st.sel.add(ev.target.dataset.id) : st.sel.delete(ev.target.dataset.id); tampil(); }
        if (ev.target.dataset.per !== undefined) { st.per = Number(ev.target.value); tampil(); }
      };
      async function detail(id) {
        const m = drawer('Detail Kontak', '', '<div id="cd-isi">' + skel(5) + '</div>', '', { lebar: true });
        const r = await API.call('crm.detail', { id }); if (!r.success) return Layer.close(m);
        const k = r.data.kontak;
        $('#cd-isi', m.el).innerHTML = '<div class="flex" style="gap:14px;margin-bottom:16px">' + av(k.ref, k.nama, '', 'l') + '<div class="grow"><h2 style="margin:0;font-size:20px">' + e(k.nama) + '</h2><div class="small muted">' + e(k.segmen) + ' · ' + e(k.unitNama || k.sumber) + (k.jabatan ? ' · ' + e(k.jabatan) : '') + '</div></div>' + (k.sumber === 'pegawai' ? '<a class="btn sm" href="#/profil/' + k.ref + '">Profil</a>' : '') + '</div>' +
          '<div class="flex wrap" style="margin-bottom:14px">' + (k.wa ? '<a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/' + k.wa.replace(/^0/, '62') + '">' + ic('wa', 's') + 'WhatsApp</a>' : '') + (k.email ? '<a class="btn sm" href="mailto:' + e(k.email) + '">' + ic('mail', 's') + 'Email</a>' : '') + (k.wa ? '<button class="btn sm" id="cd-copy">' + ic('copy', 's') + 'Salin nomor</button>' : '') + '</div>' +
          '<div class="form-grid">' + fld('Tag', '<input class="inp" id="cd-tag" value="' + e(k.tag || '') + '">') + fld('Opt-out blast', '<label class="flex"><span class="switch"><input type="checkbox" id="cd-opt" ' + (k.optOut ? 'checked' : '') + '><span></span></span>Jangan sertakan dalam blast</label>') +
          fld('Catatan', '<textarea class="ta" id="cd-cat" style="min-height:70px">' + e(k.catatan || '') + '</textarea>', { full: true }) + '</div><div class="flex" style="justify-content:flex-end;margin:10px 0 20px"><button class="btn pri sm" id="cd-save">Simpan</button></div>' +
          '<h3 style="font-size:15px">Catat Interaksi</h3><div class="flex wrap" style="margin-bottom:16px"><select class="sel sm" id="cd-k" style="width:140px">' + opsi(['Telepon', 'WA Manual', 'Kunjungan', 'Catatan']) + '</select><input class="inp sm grow" id="cd-r" placeholder="Ringkasan…"><button class="btn sm" id="cd-add">Catat</button></div>' +
          '<h3 style="font-size:15px">Linimasa</h3>' + (r.data.timeline.length ? '<div class="tl">' + r.data.timeline.map(t => '<div class="it"><span class="dt"></span><div><small>' + tglJam(t.Tanggal) + ' · ' + e(t.Kanal) + (t.Status ? ' · ' + e(t.Status) : '') + '</small><p style="color:var(--tx)">' + e(t.Ringkasan) + '</p></div></div>').join('') + '</div>' : kosong('Belum ada interaksi'));
        const cp = $('#cd-copy', m.el); if (cp) cp.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(k.wa); toast('Nomor disalin.'); };
        $('#cd-save', m.el).onclick = async () => { const r2 = await API.write('crm.save', { id, tag: $('#cd-tag', m.el).value, catatan: $('#cd-cat', m.el).value, optOut: $('#cd-opt', m.el).checked }); if (r2.success) toast(r2.message); };
        $('#cd-add', m.el).onclick = async () => { const r2 = await API.write('crm.interaksi', { kontakId: id, kanal: $('#cd-k', m.el).value, ringkasan: $('#cd-r', m.el).value }); if (r2.success) { toast(r2.message); Layer.close(m); detail(id); } };
      }
    }
  };
})();
