/* Pengaturan: akun pengguna, referensi (unit, pangkat, jabatan, cuti, libur, dokumen, umum),
   impor data (Excel & spreadsheet lama), pemantauan kuota, keamanan. */
'use strict';
(function () {
  const P = window.Pages || (window.Pages = {});
  const SA = () => App.is('SA');
  const MENU = () => [
    App.is('ADMIN') && ['akun', 'Akun Pengguna', 'users'], SA() && ['unit', 'Unit Kerja', 'building'], SA() && ['pangkat', 'Pangkat & Jabatan', 'idcard'], SA() && ['cuti', 'Jenis Cuti', 'calcheck'],
    SA() && ['libur', 'Hari Libur', 'cal'], SA() && ['dokumen', 'Jenis Dokumen', 'file'], SA() && ['umum', 'Aturan & Umum', 'sliders'], App.is('ADMIN') && ['impor', 'Impor Data', 'upload'],
    SA() && ['kuota', 'Pemantauan Kuota', 'chart'], ['keamanan', 'Keamanan', 'shield']].filter(Boolean);
  const ENUM = {
    Aktif: ['YA', 'TIDAK'], Wajib: ['YA', 'TIDAK'], Punya_Masa_Berlaku: ['YA', 'TIDAK'], Pakai_Saldo: ['YA', 'TIDAK'], Wajib_Lampiran: ['YA', 'TIDAK'], Satuan: ['KERJA', 'KALENDER'],
    Warna: ['kuning', 'teal', 'hijau', 'ungu', 'biru', 'abu'], 'REF_HARI_LIBUR.Jenis': ['Libur Nasional', 'Cuti Bersama'], 'REF_JABATAN.Jenis': ['Struktural', 'Fungsional', 'Pelaksana'], 'REF_UNIT_KERJA.Jenis': ['Kanwil', 'Kantah']
  };

  P.pengaturan = {
    judul: 'Pengaturan',
    render(el, params) {
      const menu = MENU(); let sek = params[0] && menu.some(m => m[0] === params[0]) ? params[0] : menu[0][0];
      el.innerHTML = '<div class="page-h"><div><h1>Pengaturan</h1></div></div><div class="set-wrap"><nav class="card subnav" id="st-nav"></nav><div id="st-isi"></div></div>';
      const nav = () => { $('#st-nav', el).innerHTML = menu.map(m => '<button data-s="' + m[0] + '" class="' + (m[0] === sek ? 'on' : '') + '">' + ic(m[2], 's') + m[1] + '</button>').join(''); };
      $('#st-nav', el).onclick = ev => { const b = ev.target.closest('[data-s]'); if (b) { history.replaceState(null, '', '#/pengaturan/' + b.dataset.s); sek = b.dataset.s; nav(); buka(); } };
      const buka = () => {
        API.stopWatch('pg:st'); const box = $('#st-isi', el);
        ({ akun: secAkun, unit: () => refEditor(box, [['REF_UNIT_KERJA', 'Unit Kerja', 'Kanwil dan seluruh Kantah. Email admin unit menerima ringkasan tenggat harian.']]),
          pangkat: () => refEditor(box, [['REF_PANGKAT_GOL', 'Pangkat / Golongan', 'Urutan menentukan DUK (angka lebih besar = pangkat lebih tinggi).'], ['REF_JABATAN', 'Jabatan', 'BUP menentukan TMT pensiun; Pangkat_Maks membatasi pengingat kenaikan pangkat; Urutan_DUK kecil = lebih tinggi.']]),
          cuti: () => refEditor(box, [['REF_JENIS_CUTI', 'Jenis Cuti', 'Berlaku_Untuk: PNS,CPNS,PPPK dipisah koma. Satuan KERJA mengecualikan Sabtu, Minggu & hari libur. Pakai_Saldo = mengurangi saldo cuti tahunan.']]),
          libur: () => refEditor(box, [['REF_HARI_LIBUR', 'Hari Libur & Cuti Bersama', 'Lengkapi sesuai SKB tiga menteri tahun berjalan. Hari libur tidak dihitung sebagai hari kerja cuti.']]),
          dokumen: () => refEditor(box, [['REF_JENIS_DOKUMEN', 'Jenis Dokumen', 'Folder = subfolder Drive pegawai. Wajib = dihitung dalam kelengkapan berkas.'], ['REF_CHECKLIST_PENSIUN', 'Checklist Berkas Pensiun', 'Muncul pada tenggat pensiun.']]),
          umum: () => refEditor(box, [['REF_PENGATURAN', 'Aturan & Pengaturan Umum', 'Nilai aturan kepegawaian (interval KGB, tahap pengingat, hak cuti, periode KP). Periksa terhadap ketentuan terbaru sebelum dipakai.']]),
          impor: () => secImpor(box), kuota: () => secKuota(box), keamanan: () => secKeamanan(box) }[sek] || secKeamanan)(box);
      };
      nav(); buka();
    }
  };

  /* ---------- Akun pengguna ---------- */
  function secAkun(box) {
    let data = null, q = '';
    box.innerHTML = '<div class="card pad"><div class="card-h"><div><h3>Akun Pengguna</h3><p>Login memakai NIP + kata sandi. Sandi sementara wajib diganti saat masuk pertama.</p></div><div class="flex"><div class="search" style="width:200px"><input class="inp sm" id="ak-q" placeholder="Cari…">' + ic('search', 's') + '</div><button class="btn pri sm" id="ak-massal">' + ic('key', 's') + 'Buat Akun Massal</button></div></div><div id="ak-isi">' + skel(6) + '</div></div>';
    const tampil = () => {
      const rows = data.users.filter(u => !q || (u.nip + ' ' + u.nama).toLowerCase().includes(q));
      $('#ak-isi', box).innerHTML = (data.jumlahTanpaAkun ? '<div class="notice yl" style="margin-bottom:12px">' + ic('info') + '<div>' + data.jumlahTanpaAkun + ' pegawai belum memiliki akun login. Gunakan <b>Buat Akun Massal</b>.</div></div>' : '') +
        '<div class="tblw"><table class="tbl cardify"><thead><tr><th>Pegawai</th><th>Peran</th><th>Cakupan</th><th>Status</th><th>Login terakhir</th><th></th></tr></thead><tbody>' + rows.slice(0, 400).map(u =>
          '<tr><td><b>' + e(u.nama) + '</b><div class="xs muted mono">' + e(u.nip) + '</div></td><td>' + String(u.peran).split(',').map(p => '<span class="pill ' + (p === 'SA' ? 'solid-yl' : p === 'ADMIN' ? 'yl' : p === 'PIMPINAN' ? 'info' : 'gray') + '" style="margin:1px">' + e(App.peranLabel[p] || p) + '</span>').join('') + '</td>' +
          '<td class="small">' + (u.cakupan === 'ALL' ? 'Semua unit' : e(App.unitNama(u.cakupan || u.unit))) + '</td><td>' + (u.status === 'Aktif' ? (u.terkunci ? '<span class="pill bad">Terkunci</span>' : u.wajibGanti ? '<span class="pill warn">Sandi sementara</span>' : '<span class="pill ok">Aktif</span>') : '<span class="pill gray">Nonaktif</span>') + '</td>' +
          '<td class="small muted">' + (u.login ? relatif(u.login) : 'Belum pernah') + '</td><td class="right"><button class="ib" style="width:32px;height:32px" data-u="' + u.nip + '">' + ic('hdots', 's') + '</button></td></tr>').join('') + '</tbody></table></div>' + (rows.length > 400 ? '<p class="xs muted">Menampilkan 400 dari ' + rows.length + '. Gunakan pencarian.</p>' : '');
    };
    API.watch('pg:st:ak', 'user.list', {}, d => { data = d; tampil(); });
    $('#ak-q', box).oninput = debounce(ev => { q = ev.target.value.toLowerCase(); tampil(); }, 250);
    $('#ak-massal', box).onclick = async () => {
      if (!data || !data.jumlahTanpaAkun) return toast('Semua pegawai sudah memiliki akun.', 'info');
      const unit = App.unitAktif();
      if (!await konfirmasi('Buat akun untuk ' + data.jumlahTanpaAkun + ' pegawai?', 'Setiap pegawai mendapat sandi sementara (tampil sekali, dapat diunduh Excel).' + (App.setting.NOTIF_WA_AKTIF === 'YA' ? ' Sandi juga dapat dikirim via WhatsApp bila diaktifkan di matriks notifikasi.' : ''), { ok: 'Buat akun' })) return;
      let semua = [], sisa = 1;
      while (sisa > 0) { toast('Membuat akun… ' + semua.length + ' selesai', 'info'); const r = await API.write('user.buatMassal', { unit }); if (!r.success) break; semua = semua.concat(r.data.dibuat); sisa = r.data.dibuat.length ? r.data.sisa : 0; }
      tampilSandi(semua);
    };
    box.onclick = ev => {
      const b = ev.target.closest('[data-u]'); if (!b) return;
      const u = data.users.find(x => x.nip === b.dataset.u);
      Menu.open(b, [{ t: 'Ubah peran & cakupan', ic: 'edit', fn: () => ubahPeran(u) }, { t: 'Atur ulang sandi', ic: 'key', fn: async () => { if (await konfirmasi('Atur ulang sandi ' + u.nama + '?', 'Sandi sementara baru dibuat; sesi lama berakhir.', { ok: 'Atur ulang' })) { const r = await API.write('user.resetSandi', { nip: u.nip }); if (r.success) tampilSandi([{ nip: u.nip, nama: u.nama, sandi: r.data.sandi }]); } } },
        { t: 'Buka profil', ic: 'user', fn: () => { location.hash = '#/profil/' + u.nip; } }, '-',
        { t: u.status === 'Aktif' ? 'Nonaktifkan akun' : 'Aktifkan akun', ic: 'ban', bahaya: u.status === 'Aktif', fn: async () => { const r = await API.write('user.save', { nip: u.nip, peran: String(u.peran).split(','), cakupan: u.cakupan, status: u.status === 'Aktif' ? 'Nonaktif' : 'Aktif' }); if (r.success) toast(r.message); } }]);
    };
    function ubahPeran(u) {
      const cur = String(u.peran).split(',');
      const m = drawer('Peran & Cakupan', u.nama, '<form class="stack">' + fld('Peran', '<div class="stack-s">' + ['PEGAWAI', 'PIMPINAN', 'ADMIN', 'SA'].map(r => '<label class="flex"><input type="checkbox" class="cbx" name="r_' + r + '" ' + (cur.includes(r) ? 'checked' : '') + ' ' + (r === 'PEGAWAI' || (!SA() && (r === 'ADMIN' || r === 'SA')) ? 'disabled' : '') + '><span><b>' + e(App.peranLabel[r] || r) + '</b><div class="xs muted">' + { PEGAWAI: 'Profil sendiri, ajukan cuti, unggah dokumen', PIMPINAN: 'Melihat dashboard & data unit (baca saja)', ADMIN: 'Kelola data pegawai, verifikasi cuti & dokumen unitnya', SA: 'Semua unit, referensi, pengaturan, mutasi' }[r] + '</div></span></label>').join('') + '</div>') +
        (SA() ? fld('Cakupan data', '<select class="sel" name="cakupan">' + opsi([['ALL', 'Semua unit (Kanwil & seluruh Kantah)']].concat((App.ref.REF_UNIT_KERJA || []).map(x => [x.Kode_Unit, x.Nama_Unit + ' saja'])), u.cakupan || u.unit) + '</select>', { hint: 'Kakanwil/pimpinan Kanwil biasanya "Semua unit".' }) : '') + '</form>',
        '<button class="btn" data-close>Batal</button><button class="btn pri" id="pr-ok">Simpan</button>');
      $('#pr-ok', m.el).onclick = async () => { const d = formData(m.el); const peran = ['PEGAWAI'].concat(['PIMPINAN', 'ADMIN', 'SA'].filter(r => d['r_' + r])); const r = await API.write('user.save', { nip: u.nip, peran, cakupan: d.cakupan, status: u.status }); if (r.success) { toast(r.message); Layer.close(m); } };
    }
  }

  /* ---------- Editor referensi generik ---------- */
  function refEditor(box, daftar) {
    box.innerHTML = daftar.map((x, i) => '<div class="card pad" style="margin-bottom:16px" id="re-' + i + '"><div class="card-h"><div><h3>' + e(x[1]) + '</h3><p>' + e(x[2]) + '</p></div><div class="flex"><button class="btn sm" data-add="' + i + '">' + ic('plus', 's') + 'Baris</button><button class="btn pri sm" data-save="' + i + '">' + ic('check', 's') + 'Simpan</button></div></div><div class="re-body">' + skel(5) + '</div></div>').join('');
    const st = {};
    daftar.forEach((x, i) => {
      API.get('ref.get', { sheet: x[0] }, { maxAge: 0 }).then(d => { st[i] = { sheet: x[0], kolom: d.kolom, rows: d.rows.map(r => Object.assign({}, r)) }; gambar(i); }).catch(er => { $('#re-' + i + ' .re-body', box).innerHTML = kosong('Gagal memuat', er.message); });
    });
    const sel = (sheet, k, v, ri) => { const en = ENUM[sheet + '.' + k] || ENUM[k]; return en ? '<select data-r="' + ri + '" data-k="' + k + '">' + opsi(en, v, '') + '</select>' : null; };
    const gambar = i => {
      const s = st[i], wrap = $('#re-' + i + ' .re-body', box);
      wrap.innerHTML = '<div class="tblw" style="max-height:520px;overflow:auto"><table class="tbl edit-tbl"><thead><tr>' + s.kolom.map(k => '<th>' + e(k.replace(/_/g, ' ')) + '</th>').join('') + '<th></th></tr></thead><tbody>' +
        s.rows.map((r, ri) => '<tr>' + s.kolom.map(k => '<td>' + (sel(s.sheet, k, r[k], ri) || '<input data-r="' + ri + '" data-k="' + k + '" value="' + e(r[k] == null ? '' : r[k]) + '" ' + (k === 'Tanggal' ? 'type="date"' : '') + ' style="' + (k === 'Nilai' || k === 'Nama_Unit' || k === 'Nama_Jabatan' || k === 'Keterangan' ? 'min-width:220px' : '') + '">') + '</td>').join('') + '<td><button class="ib plain" style="width:28px;height:28px" data-del="' + i + '|' + ri + '" aria-label="Hapus baris">' + ic('x', 's') + '</button></td></tr>').join('') + '</tbody></table></div><p class="xs muted">' + s.rows.length + ' baris</p>';
    };
    box.oninput = box.onchange = ev => { const t = ev.target; if (t.dataset.r === undefined) return; const i = Number(t.closest('[id^=re-]').id.slice(3)); st[i].rows[t.dataset.r][t.dataset.k] = t.value; t.closest('tr').classList.add('dirty'); };
    box.onclick = async ev => {
      const a = ev.target.closest('[data-add]'), d = ev.target.closest('[data-del]'), s = ev.target.closest('[data-save]');
      if (a) { const i = a.dataset.add; st[i].rows.push({}); gambar(i); const w = $('#re-' + i + ' .tblw', box); w.scrollTop = w.scrollHeight; }
      if (d) { const [i, ri] = d.dataset.del.split('|'); st[i].rows.splice(ri, 1); gambar(i); }
      if (s) {
        const i = s.dataset.save, x = st[i]; sibuk(s, true, 'Menyimpan…');
        const r = await API.write('ref.save', { sheet: x.sheet, rows: x.rows.filter(o => Object.values(o).some(v => String(v || '').trim())) });
        sibuk(s, false);
        if (r.success) { toast(r.message); const b = await API.get('boot', {}, { maxAge: 0 }); App.terapkanBoot(b); }
      }
    };
  }

  /* ---------- Impor data ---------- */
  const TEMPLATE = {
    pegawai: { NIP: '199001012015031001', 'Nama Lengkap': 'Contoh Nama', 'Gelar Depan': '', 'Gelar Belakang': 'S.H.', 'Tempat Lahir': 'Makassar', 'Tanggal Lahir': '1990-01-01', 'Jenis Kelamin': 'L', Agama: 'Islam', NIK: '', 'Status Kepegawaian': 'PNS', 'TMT CPNS': '2015-03-01', 'TMT PNS': '2016-03-01', 'Pangkat/Gol': 'III/b', 'TMT Pangkat': '2019-04-01', Jabatan: 'Pengolah Data dan Informasi', 'Jenis Jabatan': 'Pelaksana', 'TMT Jabatan': '2019-01-02', 'Unit Kerja': 'Kantah Kota Makassar', 'Sub Unit': 'Seksi Penetapan Hak dan Pendaftaran', 'NIP Atasan': '', Pendidikan: 'S1', Jurusan: 'Hukum', 'Diklat Jabatan': '', 'TMT KGB Terakhir': '2023-03-01', 'Gaji Pokok': '', 'No HP': '081234567890', Email: 'contoh@atrbpn.go.id', Alamat: '' },
    pangkat: { NIP: '199001012015031001', 'Pangkat/Gol': 'III/b', TMT: '2019-04-01', 'Jenis KP': 'Reguler', 'No SK': '', 'Tgl SK': '', 'Pejabat Penetap': '' },
    jabatan: { NIP: '199001012015031001', Jabatan: 'Pengolah Data dan Informasi', 'Jenis Jabatan': 'Pelaksana', 'Unit Kerja': 'Kantah Kota Makassar', 'Sub Unit': '', TMT: '2019-01-02', 'Jenis Perubahan': 'Pengangkatan', 'No SK': '', 'Tgl SK': '' },
    pendidikan: { NIP: '199001012015031001', Jenjang: 'S1', Jurusan: 'Hukum', Institusi: 'Universitas Hasanuddin', 'Tahun Lulus': '2012', 'No Ijazah': '' },
    kgb: { NIP: '199001012015031001', 'TMT KGB': '2023-03-01', 'Gaji Lama': '', 'Gaji Baru': '', 'Masa Kerja Golongan': '', 'No SK': '', 'Tgl SK': '' },
    saldo: { NIP: '199001012015031001', Tahun: String(new Date().getFullYear()), 'Hak N': '12', 'Sisa N1': '0', 'Sisa N2': '0', Terpakai: '0', Penyesuaian: '0' }
  };
  const JENIS_IMPOR = [['pegawai', 'Data pegawai'], ['pangkat', 'Riwayat pangkat'], ['jabatan', 'Riwayat jabatan / mutasi'], ['pendidikan', 'Riwayat pendidikan'], ['kgb', 'Riwayat KGB'], ['saldo', 'Saldo cuti awal']];
  function secImpor(box) {
    let wb = null, hasil = null;
    box.innerHTML = '<div class="card pad" style="margin-bottom:16px"><div class="card-h"><div><h3 style="font-size:20px">Impor Data Massal (Excel)</h3><p>Unggah berkas Excel untuk menambah atau memperbarui data secara massal. Header dibaca berdasarkan nama kolom.</p></div><button class="link" id="im-tpl">' + ic('dl', 's') + ' Unduh Template Impor</button></div>' +
      '<label class="drop" id="im-drop" style="padding:40px"><span class="ci">' + ic('cloud') + '</span><b>Seret berkas Excel (.xlsx) ke sini atau klik untuk memilih</b><span class="small muted">Maksimal 3.000 baris per sheet · Format .xlsx atau .csv · Kolom NIP harus berformat <b>Teks</b> agar 18 digit tidak berubah</span><span class="xs b nm" style="color:var(--teal)"></span><input type="file" hidden accept=".xlsx,.xls,.csv"></label>' +
      '<div id="im-opsi" class="hide" style="margin-top:16px"><div class="form-grid">' + fld('Sheet di berkas', '<select class="sel" id="im-sh"></select>') + fld('Jenis data', '<select class="sel" id="im-j">' + opsi(JENIS_IMPOR, 'pegawai') + '</select>') +
      '<label class="flex full"><input type="checkbox" class="cbx" id="im-timpa"> Perbarui data yang sudah ada (NIP sama) — bila tidak dicentang, data lama dilewati</label></div><div class="flex" style="margin-top:12px"><button class="btn" id="im-uji">' + ic('search', 's') + 'Uji Coba (Dry-Run)</button></div></div>' +
      '<div id="im-hasil"></div></div>' + (SA() ? '<div class="card pad"><div class="card-h"><div><h3>Impor dari Spreadsheet Aplikasi Lama</h3><p>Spreadsheet lama hanya DIBACA, tidak pernah diubah. Harus dapat dibuka oleh akun Google pemilik aplikasi.</p></div></div><div class="flex wrap"><input class="inp grow" id="ol-src" placeholder="Tempel URL atau ID spreadsheet lama"><button class="btn" id="ol-cek">Baca Daftar Sheet</button></div><div id="ol-isi"></div></div>' : '');
    $('#im-tpl', box).onclick = () => { const o = {}; JENIS_IMPOR.forEach(j => { o[j[1]] = [TEMPLATE[j[0]]]; }); eksporExcel('Template Impor SIMPEG', o); };
    const dz = $('#im-drop', box), inp = $('input', dz);
    ['dragover', 'dragenter'].forEach(v => dz.addEventListener(v, x => { x.preventDefault(); dz.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(v => dz.addEventListener(v, () => dz.classList.remove('over')));
    dz.addEventListener('drop', x => { x.preventDefault(); if (x.dataTransfer.files[0]) baca(x.dataTransfer.files[0]); });
    inp.onchange = () => inp.files[0] && baca(inp.files[0]);
    async function baca(file) {
      $('.nm', dz).textContent = 'Membaca ' + file.name + '…';
      try { wb = await bacaExcel(file); } catch (er) { $('.nm', dz).textContent = ''; return toast('Berkas tidak dapat dibaca: ' + er.message, 'err'); }
      $('.nm', dz).textContent = file.name + ' · ' + Object.keys(wb).length + ' sheet';
      $('#im-sh', box).innerHTML = Object.keys(wb).map(n => '<option>' + e(n) + '</option>').join('');
      const tebak = n => { const s = n.toLowerCase(); return /pangkat/.test(s) ? 'pangkat' : /jabatan|mutasi/.test(s) ? 'jabatan' : /didik/.test(s) ? 'pendidikan' : /kgb|gaji/.test(s) ? 'kgb' : /saldo|cuti/.test(s) ? 'saldo' : 'pegawai'; };
      $('#im-sh', box).onchange = () => { $('#im-j', box).value = tebak($('#im-sh', box).value); };
      $('#im-sh', box).onchange(); $('#im-opsi', box).classList.remove('hide');
    }
    const jalan = async uji => {
      const rows = wb[$('#im-sh', box).value] || [], jenis = $('#im-j', box).value;
      if (!rows.length) return toast('Sheet kosong.', 'warn');
      const b = uji ? $('#im-uji', box) : $('#im-go', box); sibuk(b, true, uji ? 'Memeriksa…' : 'Menyimpan…');
      const r = await (uji ? API.call : API.write).call(API, 'impor.run', { jenis, rows, dryRun: uji, timpa: $('#im-timpa', box).checked }, { timeout: 300000 });
      sibuk(b, false); if (!r.success) return;
      hasil = r.data; toast(r.message, uji ? 'info' : 'ok');
      const L = r.data;
      $('#im-hasil', box).innerHTML = '<div class="flex between" style="margin:20px 0 10px"><b>' + (uji ? 'Hasil Uji Coba (Dry-Run)' : 'Hasil Impor') + '</b><span class="small muted">' + L.sumber + ' baris diperiksa</span></div>' +
        '<div class="flex wrap" style="margin-bottom:12px"><span class="pill ok">' + L.ditambah + ' ditambah</span><span class="pill info">' + L.diperbarui + ' diperbarui</span><span class="pill gray">' + L.dilewati + ' dilewati</span><span class="pill bad">' + L.bermasalah + ' bermasalah</span></div>' +
        '<div class="tblw" style="max-height:420px;overflow:auto"><table class="tbl"><thead><tr><th>NIP</th><th>Nama Pegawai</th><th>Unit Kerja</th><th>Status Validasi</th></tr></thead><tbody>' + L.baris.map(x =>
          '<tr><td class="mono" style="' + (x.status === 'Bermasalah' ? 'color:var(--bad)' : '') + '">' + e(x.nip) + '</td><td>' + e(x.nama) + '</td><td class="small">' + e(x.unit) + '</td><td>' + (x.status === 'Bermasalah' ? '<span class="pill bad" style="height:auto;white-space:normal;padding:3px 9px">' + ic('alert', 's') + 'Bermasalah (' + e(x.alasan) + ')</span>' : '<span class="pill ' + (/Ditambah|Diperbarui/.test(x.status) ? 'teal' : 'gray') + '">' + ic('okc', 's') + e(x.status === 'Ditambah' ? 'Valid' : x.status) + '</span>') + '</td></tr>').join('') + '</tbody></table></div>' +
        (uji && (L.ditambah || L.diperbarui) ? '<div class="flex" style="justify-content:flex-end;margin-top:14px"><button class="btn pri" id="im-go">' + ic('check') + 'Simpan Data Valid (' + (L.ditambah + L.diperbarui) + ')</button></div>' : '');
      const go = $('#im-go', box); if (go) go.onclick = () => jalan(false);
    };
    $('#im-uji', box).onclick = () => jalan(true);
    if (SA()) {
      $('#ol-cek', box).onclick = async () => {
        const src = $('#ol-src', box).value.trim(); if (!src) return;
        const r = await API.call('impor.sumber', { source: src, daftarSheet: true }); if (!r.success) return;
        const sh = r.data.sheets;
        $('#ol-isi', box).innerHTML = '<p class="small" style="margin:12px 0">Spreadsheet: <b>' + e(r.data.nama) + '</b>. Pasangkan sheet lama dengan jenis data (urutan proses: pegawai dulu, lalu riwayat).</p><div class="form-grid">' +
          JENIS_IMPOR.map(j => fld(j[1], '<select class="sel" data-map="' + j[0] + '">' + opsi(sh.map(s => [s.nama, s.nama + ' (' + s.baris + ' baris)']), '', '— lewati —') + '</select>')).join('') +
          '<label class="flex full"><input type="checkbox" class="cbx" id="ol-timpa"> Perbarui data yang sudah ada</label></div><div class="flex" style="margin-top:12px"><button class="btn" id="ol-uji">Pindai (Dry-Run)</button><button class="btn pri" id="ol-go">Jalankan Impor</button></div><div id="ol-hasil"></div>';
        const run = async uji => {
          const sheets = {}; $$('[data-map]', box).forEach(s => { if (s.value) sheets[s.dataset.map] = s.value; });
          if (!Object.keys(sheets).length) return toast('Pilih minimal satu sheet.', 'warn');
          if (!uji && !await konfirmasi('Jalankan impor?', 'Data dari spreadsheet lama akan ditambahkan. Aman diulang (data yang sama tidak digandakan).', { ok: 'Jalankan' })) return;
          toast(uji ? 'Memindai…' : 'Mengimpor… (dapat memakan beberapa menit)', 'info');
          const res = await (uji ? API.call : API.write).call(API, 'impor.sumber', { source: src, sheets, dryRun: uji, timpa: $('#ol-timpa', box).checked }, { timeout: 330000 });
          if (!res.success) return;
          const L = res.data.laporan;
          $('#ol-hasil', box).innerHTML = '<div class="tblw" style="margin-top:14px"><table class="tbl"><thead><tr><th>Data</th><th class="num">Di app lama</th><th class="num">Ditambah</th><th class="num">Diperbarui</th><th class="num">Dilewati</th><th class="num">Bermasalah</th></tr></thead><tbody>' +
            Object.keys(L).map(k => '<tr><td class="b">' + e((JENIS_IMPOR.find(j => j[0] === k) || [k, k])[1]) + '</td>' + (L[k].error ? '<td colspan="5" style="color:var(--bad)">' + e(L[k].error) + '</td>' : '<td class="num">' + (L[k].sumber || 0) + '</td><td class="num">' + (L[k].ditambah || 0) + '</td><td class="num">' + (L[k].diperbarui || 0) + '</td><td class="num">' + (L[k].dilewati || 0) + '</td><td class="num">' + (L[k].bermasalah || 0) + '</td>') + '</tr>').join('') + '</tbody></table></div>' +
            Object.keys(L).filter(k => L[k].baris && L[k].baris.length).map(k => '<details style="margin-top:8px"><summary class="small b">Baris bermasalah: ' + e(k) + '</summary><div class="small muted">' + L[k].baris.map(b => e(b.nip + ' — ' + b.alasan)).join('<br>') + '</div></details>').join('');
          toast(res.message, uji ? 'info' : 'ok');
        };
        $('#ol-uji', box).onclick = () => run(true); $('#ol-go', box).onclick = () => run(false);
      };
    }
  }

  /* ---------- Pemantauan kuota ---------- */
  function secKuota(box) {
    box.innerHTML = '<div class="card pad">' + skel(6) + '</div>';
    const muat = async fresh => {
      const r = await API.call('sys.status', { fresh }); if (!r.success) return;
      const s = r.data, em = 100 - s.emailSisa, dr = s.driveBatas ? Math.round(s.driveTerpakai / s.driveBatas * 100) : 0;
      box.innerHTML = '<div class="card pad" style="margin-bottom:16px"><div class="card-h"><h3>Pemantauan Kuota Sistem</h3><div class="flex"><span class="xs muted">Diperbarui ' + relatif(s.waktu) + '</span><button class="btn sm" id="kq-r">' + ic('refresh', 's') + 'Muat ulang</button></div></div><div class="grid g2">' +
        '<div class="panel" style="padding:16px"><div class="flex between small"><b>Kuota Email Harian: ' + Math.max(0, em) + ' / 100 terpakai</b><span class="muted">sisa ' + s.emailSisa + '</span></div><div class="prog" style="margin-top:10px"><i style="width:' + Math.min(100, Math.max(0, em)) + '%"></i></div></div>' +
        '<div class="panel" style="padding:16px"><div class="flex between small"><b>Penyimpanan Google Drive: ' + (s.driveTerpakai / 1e9).toFixed(1) + ' / ' + (s.driveBatas / 1e9).toFixed(0) + ' GB</b><span class="muted">' + dr + '%</span></div><div class="prog ' + (dr > 80 ? 'red' : 'teal') + '" style="margin-top:10px"><i style="width:' + dr + '%"></i></div></div></div></div>' +
        '<div class="grid g2"><div class="card pad"><h3 style="margin:0 0 12px">Status Layanan Latar</h3><div class="stack-s small">' +
        [['Trigger aktif', s.triggers.join(', ') || '<span style="color:var(--bad)">tidak ada — jalankan pasangTrigger()</span>'], ['Pemanas cache', s.keepWarm === 'off' ? 'Mati' : 'Aktif · terakhir ' + (s.warmTerakhir ? relatif(JSON.parse(s.warmTerakhir).at) : '-')], ['Pindai tenggat terakhir', s.scanTerakhir ? tglJam(s.scanTerakhir) : '-'],
          ['Antrean notifikasi', s.antrean ? 'Ada pesan menunggu' : 'Kosong'], ['Pekerjaan latar (surat PDF)', s.jobs + ' menunggu'], ['Token Fonnte', s.fonnte.ada ? e(s.fonnte.samar) : 'Belum diisi'], ['Script Properties', Math.round(s.ukuranProperties / 1024) + ' / 500 KB'], ['Versi server', s.versi]]
          .map(x => '<div class="flex between" style="border-bottom:1px dashed var(--line);padding:6px 0"><span class="muted">' + x[0] + '</span><span class="b" style="text-align:right">' + x[1] + '</span></div>').join('') +
        '</div><button class="btn block" id="kq-seg" style="margin-top:14px">' + ic('refresh', 's') + 'Segarkan Cache Server</button><p class="xs muted">Gunakan setelah mengedit data langsung di Google Sheets.</p></div>' +
        '<div class="card pad"><h3 style="margin:0 0 12px">Jumlah Baris Data</h3><div class="stack-s small">' + Object.keys(s.baris).map(k => '<div class="flex between" style="border-bottom:1px dashed var(--line);padding:5px 0"><span class="muted">' + e(k) + '</span><b class="mono">' + num(s.baris[k]) + '</b></div>').join('') + '</div>' +
        '<div class="flex wrap" style="margin-top:14px"><a class="btn sm" target="_blank" rel="noopener" href="' + e(s.spreadsheet.db) + '">' + ic('ext', 's') + 'Spreadsheet Data</a><a class="btn sm" target="_blank" rel="noopener" href="' + e(s.spreadsheet.ref) + '">' + ic('ext', 's') + 'Spreadsheet Referensi</a></div></div></div>';
      $('#kq-r', box).onclick = () => muat(true);
      $('#kq-seg', box).onclick = async () => { const r2 = await API.write('sys.segarkan', {}); if (r2.success) toast(r2.message); };
    };
    muat(false);
  }

  /* ---------- Keamanan ---------- */
  function secKeamanan(box) {
    box.innerHTML = (App.pegawaiTerhubung ? '<div class="card pad" style="margin-bottom:16px"><h3 style="margin:0 0 4px">Ganti Kata Sandi</h3><p class="small muted" style="margin:0 0 14px">Minimal 8 karakter, berisi huruf dan angka. Semua perangkat lain akan keluar otomatis.</p><form id="gs" class="form-grid" style="max-width:640px">' +
      fld('Kata sandi lama', '<input class="inp" type="password" name="lama" autocomplete="current-password">', { full: true }) + fld('Kata sandi baru', '<input class="inp" type="password" name="baru" autocomplete="new-password">') + fld('Ulangi sandi baru', '<input class="inp" type="password" name="ulang" autocomplete="new-password">') +
      '<div class="full"><button class="btn pri">Simpan Kata Sandi</button></div></form></div>' : '') +
      (SA() ? '<div class="card pad"><h3 style="margin:0 0 4px">Akses Darurat</h3><p class="small muted" style="margin:0 0 14px">Akun <b>darurat</b> dipakai bila tidak ada Super Admin yang bisa masuk. Ganti sandinya setelah masuk pertama, simpan di tempat aman.</p><form id="dg" class="form-grid" style="max-width:640px">' +
        fld('Sandi darurat baru', '<input class="inp" type="password" name="baru" autocomplete="new-password">', { hint: 'Minimal 12 karakter, huruf dan angka.' }) + fld('Ulangi', '<input class="inp" type="password" name="ulang" autocomplete="new-password">') +
        '<div class="full"><button class="btn dark">Ganti Sandi Darurat</button></div></form></div>' : '');
    const gs = $('#gs', box);
    if (gs) gs.onsubmit = async ev => { ev.preventDefault(); const d = formData(gs); if (d.baru !== d.ulang) return toast('Ulangan sandi tidak sama.', 'err'); const r = await API.call('auth.gantiSandi', { lama: d.lama, baru: d.baru }); if (r.success) { API.setToken(r.data.token); gs.reset(); toast(r.message); } };
    const dg = $('#dg', box);
    if (dg) dg.onsubmit = async ev => { ev.preventDefault(); const d = formData(dg); if (d.baru !== d.ulang) return toast('Ulangan sandi tidak sama.', 'err'); const r = await API.call('sys.daruratGanti', { baru: d.baru }); if (r.success) { if (r.data && r.data.token) API.setToken(r.data.token); dg.reset(); toast(r.message); } };
  }
})();
