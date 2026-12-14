/* Data Pegawai: direktori kartu (persis referensi), filter, aksi massal,
   formulir tambah/ubah pegawai, usulan perubahan & mutasi. */
'use strict';
(function () {
  const P = window.Pages || (window.Pages = {});
  const st = { hal: 1, per: Number(localStorage.getItem('simpeg.per') || 12), q: '', f: { aktif: 'Aktif' }, sel: new Set(), rows: [], all: [] };
  const GOL = [['I', 'Golongan I'], ['II', 'Golongan II'], ['III', 'Golongan III'], ['IV', 'Golongan IV'], ['PPPK', 'PPPK']];

  P.pegawai = {
    judul: 'Data Pegawai',
    boleh: () => App.manajer || App.is('ATASAN'),
    render(el, params, q) {
      st.sel = new Set(); st.hal = 1; if (App.unitAktif()) st.f.unit = App.unitAktif(); else delete st.f.unit;
      el.innerHTML = '<div class="toolbar" id="pg-tb"></div><div id="pg-cards"><div class="cards">' + skel(8, 'sk-card') + '</div></div><div id="pg-pager"></div>';
      API.watch('pg:peg', 'peg.list', {}, d => { st.all = d.r.map(r => { const o = {}; d.h.forEach((k, i) => o[k] = r[i]); return o; }); terapkan(el); }, { maxAge: 15000 });
      if (App.is('ADMIN')) API.watch('pg:usl', 'usulan.list', {}, d => { st.usulan = d.filter(u => u.bolehPutus); toolbar(el); if (q.usulan && st.usulan.length && !st._usulOpen) { st._usulOpen = 1; bukaUsulan(); } });
      el.onclick = ev => klik(ev, el);
      el.onchange = ev => {
        if (ev.target.matches('[data-per]')) { st.per = Number(ev.target.value); localStorage.setItem('simpeg.per', st.per); st.hal = 1; tampil(el); }
        if (ev.target.matches('.pcard .cbx')) { const n = ev.target.closest('.pcard').dataset.nip; ev.target.checked ? st.sel.add(n) : st.sel.delete(n); ev.target.closest('.pcard').classList.toggle('sel', ev.target.checked); toolbar(el); }
      };
    }
  };

  function terapkan(el) {
    const q = st.q.toLowerCase(), f = st.f;
    st.rows = st.all.filter(p => {
      if (f.aktif === 'Aktif' && p.Status_Aktif !== 'Aktif') return false;
      if (f.aktif === 'Nonaktif' && p.Status_Aktif === 'Aktif') return false;
      if (f.unit && p.Kode_Unit !== f.unit) return false;
      if (f.status && p.Status_Kepegawaian !== f.status) return false;
      if (f.jenis && p.Jenis_Jabatan !== f.jenis) return false;
      if (f.gol) { const g = p.Status_Kepegawaian === 'PPPK' ? 'PPPK' : String(p.Pangkat_Gol || '').split('/')[0]; if (g !== f.gol) return false; }
      if (f.verif && !Number(p.Verif)) return false;
      if (f.akun === 'belum' && Number(p.Akun)) return false;
      if (f.baru && !Number(p.Baru)) return false;
      if (q && !(p.NIP + ' ' + p.Nama + ' ' + p.Jabatan + ' ' + p.Sub_Unit + ' ' + App.unitNama(p.Kode_Unit)).toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => String(a.Nama).localeCompare(String(b.Nama), 'id'));
    toolbar(el); tampil(el);
  }
  function jmlFilter() { return Object.keys(st.f).filter(k => st.f[k] && !(k === 'aktif' && st.f[k] === 'Aktif') && !(k === 'unit' && st.f.unit === App.unitAktif())).length; }
  function toolbar(el) {
    const tb = $('#pg-tb', el); if (!tb) return;
    const baru = st.all.filter(p => Number(p.Baru) && p.Status_Aktif === 'Aktif').length, nSel = st.sel.size, admin = App.is('ADMIN'), nf = jmlFilter();
    tb.innerHTML = '<h1>' + num(st.rows.length) + ' Pegawai</h1>' + (baru ? '<button class="tag-gray" data-a="baru" style="border:0;cursor:pointer">+' + baru + ' Pegawai Baru</button>' : '') +
      '<button class="btn" data-a="filter">' + ic('filter') + 'Filter' + (nf ? ' <span class="pill solid-yl" style="height:18px">' + nf + '</span>' : '') + '</button>' +
      '<div class="search dsk" style="width:220px"><input class="inp sm" id="pg-q" placeholder="Cari nama / NIP…" value="' + e(st.q) + '">' + ic('search', 's') + '</div>' +
      (st.usulan && st.usulan.length ? '<button class="btn" data-a="usulan">' + ic('edit', 's') + 'Usulan <span class="pill warn" style="height:18px">' + st.usulan.length + '</span></button>' : '') +
      '<span class="grow"></span>' +
      (nSel ? '<span class="b">' + nSel + ' Dipilih</span><button class="ib" data-a="salin" title="Salin NIP terpilih">' + ic('copy', 's') + '</button><button class="ib dark" data-a="massal" aria-label="Aksi massal">' + ic('vdots') + '</button><span class="vsep dsk"></span>' : '') +
      '<button class="ib dsk" data-a="eks" title="Unduh Excel">' + ic('dl') + '</button><button class="ib dsk" data-a="print" title="Cetak">' + ic('print') + '</button>' +
      (admin ? '<button class="btn dark" data-a="tambah">' + ic('plus') + 'Tambah Pegawai</button>' : '');
    const qi = $('#pg-q', tb); qi.oninput = debounce(() => { st.q = qi.value; st.hal = 1; terapkan(el); setTimeout(() => { const x = $('#pg-q', el); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }, 0); }, 250);
  }
  function tampil(el) {
    const box = $('#pg-cards', el); if (!box) return;
    const n = Math.ceil(st.rows.length / st.per) || 1; if (st.hal > n) st.hal = n;
    const rows = st.rows.slice((st.hal - 1) * st.per, st.hal * st.per);
    box.innerHTML = rows.length ? '<div class="cards">' + rows.map(kartu).join('') + '</div>' : '<div class="card">' + kosong('Tidak ada pegawai', st.all.length ? 'Ubah kata kunci atau filter.' : 'Belum ada data. Tambahkan pegawai atau impor dari Excel.', App.is('ADMIN') ? '<div class="flex"><button class="btn pri" data-a="tambah">' + ic('plus') + 'Tambah Pegawai</button><a class="btn" href="#/pengaturan/impor">Impor Excel</a></div>' : '') + '</div>';
    $('#pg-pager', el).innerHTML = st.rows.length > 8 ? pager(st.rows.length, st.hal, st.per, [12, 20, 40, 80]) : '';
    Foto.hydrate(box);
  }
  function kartu(p) {
    const sel = st.sel.has(p.NIP), unit = App.unitNama(p.Kode_Unit), pg = p.Status_Kepegawaian === 'PPPK' ? String(p.Pangkat_Gol || '').replace('PPPK-', 'Gol. ') + ' (PPPK)' : App.pangkat(p.Pangkat_Gol);
    return '<article class="pcard ' + (sel ? 'sel' : '') + '" data-nip="' + e(p.NIP) + '" tabindex="0">' +
      '<div class="top">' + (App.is('ADMIN') ? '<input type="checkbox" class="cbx" aria-label="Pilih ' + e(p.Nama) + '" ' + (sel ? 'checked' : '') + '>' : '') + '<span class="grow"></span>' + pillStatusPeg(p.Status_Aktif, Number(p.Verif)) +
      '<button class="dots" data-a="kartu" aria-label="Menu">' + ic('hdots', 's') + '</button></div>' +
      '<div class="ph">' + av(p.NIP, p.Nama, p.Foto_Ver) + (Number(p.Baru) ? '<span class="pill new">Pegawai Baru</span>' : '') + '</div>' +
      '<div class="nm">' + e(namaL(p)) + '</div><div class="jb">' + e(p.Jabatan || '—') + '</div>' +
      '<div class="panel"><div><small>Unit Kerja</small><b title="' + e(unit) + '">' + e(unit) + '</b></div><div><small>Pangkat/Gol</small><b title="' + e(pg) + '">' + e(pg) + '</b></div></div>' +
      '<div class="ct">' + ic('mail') + '<span>' + e(p.Email || '—') + '</span></div><div class="ct">' + ic('phone') + '<span class="mono">' + e(p.No_HP ? fmtHp(p.No_HP) : '—') + '</span></div></article>';
  }
  function fmtHp(h) { h = String(h); return /\*/.test(h) ? h : h.replace(/^0/, '+62 ').replace(/(\d{3})(\d{4})(\d+)$/, '$1-$2-$3'); }

  function klik(ev, el) {
    const a = ev.target.closest('[data-a]'), pgb = ev.target.closest('[data-pg]');
    if (pgb && !pgb.disabled) { st.hal = Number(pgb.dataset.pg); tampil(el); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (!a) { const c = ev.target.closest('.pcard'); if (c && !ev.target.closest('.cbx')) location.hash = '#/profil/' + c.dataset.nip; return; }
    const act = a.dataset.a;
    if (act === 'filter') return bukaFilter(el);
    if (act === 'baru') { st.f.baru = !st.f.baru; st.hal = 1; return terapkan(el); }
    if (act === 'tambah') return PegForm.buka();
    if (act === 'usulan') return bukaUsulan();
    if (act === 'eks') return eksporPeg(st.rows);
    if (act === 'print') return cetakPeg(st.rows);
    if (act === 'salin') { navigator.clipboard && navigator.clipboard.writeText(Array.from(st.sel).join('\n')); return toast(st.sel.size + ' NIP disalin.'); }
    if (act === 'massal') return Menu.open(a, [
      { t: 'Kirim Pesan WhatsApp', ic: 'wa', fn: () => { sessionStorage.setItem('simpeg.blast', JSON.stringify(st.all.filter(p => st.sel.has(p.NIP)).map(p => ({ nip: p.NIP, nama: namaL(p) })))); location.hash = '#/wa'; } },
      { t: 'Ekspor Terpilih (Excel)', ic: 'dl', fn: () => eksporPeg(st.all.filter(p => st.sel.has(p.NIP))) },
      { t: 'Buat Akun Login', ic: 'key', fn: () => buatAkunMassal(Array.from(st.sel)) }, '-',
      { t: 'Tandai Pensiun', ic: 'walk', fn: () => ubahStatus('Pensiun') }, { t: 'Nonaktifkan (Berhenti)', ic: 'ban', bahaya: true, fn: () => ubahStatus('Berhenti') }]);
    if (act === 'kartu') {
      const nip = a.closest('.pcard').dataset.nip, it = [{ t: 'Lihat Profil', ic: 'user', fn: () => { location.hash = '#/profil/' + nip; } }];
      if (App.is('ADMIN')) it.push({ t: 'Ubah Data', ic: 'edit', fn: () => PegForm.buka(nip) });
      it.push({ t: 'Riwayat', ic: 'history', fn: () => { location.hash = '#/profil/' + nip + '?tab=pangkat'; } }, { t: 'Unggah Dokumen', ic: 'upload', fn: () => DokForm.buka(nip) });
      return Menu.open(a, it);
    }
  }
  async function ubahStatus(status) {
    const n = st.sel.size; if (!n) return;
    if (!await konfirmasi('Ubah status ' + n + ' pegawai?', 'Status menjadi <b>' + e(status) + '</b>. Akun login mereka ikut dinonaktifkan. Data & riwayat tetap tersimpan.', { ok: 'Ubah status', bahaya: true })) return;
    const r = await API.write('peg.status', { nips: Array.from(st.sel), status });
    if (r.success) { toast(r.message); st.sel.clear(); }
  }
  async function buatAkunMassal(nips) {
    const r = await API.write('user.buatMassal', { nips });
    if (r.success) tampilSandi(r.data.dibuat);
  }
  window.tampilSandi = function (list) {
    if (!list || !list.length) return toast('Semua pegawai terpilih sudah memiliki akun.', 'info');
    modal('<h2>' + list.length + ' akun dibuat</h2><p class="muted small">Sandi sementara hanya tampil sekali. Unduh atau bagikan ke masing-masing pegawai; mereka wajib menggantinya saat masuk pertama.</p>' +
      '<div class="tblw" style="max-height:300px;overflow:auto;margin-top:12px"><table class="tbl"><thead><tr><th>NIP</th><th>Nama</th><th>Sandi sementara</th></tr></thead><tbody>' + list.map(x => '<tr><td class="mono">' + e(x.nip) + '</td><td>' + e(x.nama) + '</td><td class="mono b">' + e(x.sandi) + '</td></tr>').join('') + '</tbody></table></div>' +
      '<div class="mf"><button class="btn" id="ak-dl">' + ic('dl') + 'Unduh Excel</button><button class="btn pri" data-close>Selesai</button></div>');
    $('#ak-dl').onclick = () => eksporExcel('Akun SIMPEG ' + today(), { Akun: list.map(x => ({ NIP: x.nip, Nama: x.nama, Unit: x.unit || '', 'Sandi Sementara': x.sandi })) });
  };

  function bukaFilter(el) {
    const f = st.f, units = App.units();
    const m = drawer('Filter Pegawai', 'Saring daftar pegawai', '<form id="ff" class="stack">' +
      (App.me.cakupan === 'ALL' ? fld('Unit kerja', '<select class="sel" name="unit">' + opsi(units.map(u => [u.Kode_Unit, u.Nama_Unit]), f.unit, 'Semua unit') + '</select>') : '') +
      fld('Status aktif', '<select class="sel" name="aktif">' + opsi([['Aktif', 'Aktif'], ['Nonaktif', 'Nonaktif (pensiun/berhenti/mutasi keluar)'], ['', 'Semua']], f.aktif) + '</select>') +
      fld('Status kepegawaian', '<select class="sel" name="status">' + opsi(['PNS', 'CPNS', 'PPPK'], f.status, 'Semua') + '</select>') +
      fld('Golongan', '<select class="sel" name="gol">' + opsi(GOL, f.gol, 'Semua') + '</select>') +
      fld('Jenis jabatan', '<select class="sel" name="jenis">' + opsi(['Struktural', 'Fungsional', 'Pelaksana'], f.jenis, 'Semua') + '</select>') +
      fld('Akun login', '<select class="sel" name="akun">' + opsi([['belum', 'Belum punya akun']], f.akun, 'Semua') + '</select>') +
      '<label class="flex"><input type="checkbox" class="cbx" name="verif" ' + (f.verif ? 'checked' : '') + '> Hanya yang belum diverifikasi (dokumen/usulan menunggu)</label></form>',
      '<button class="btn ghost" id="ff-reset">Atur ulang</button><button class="btn pri" id="ff-ok">Terapkan</button>');
    $('#ff-ok', m.el).onclick = () => { const d = formData(m.el); st.f = { aktif: d.aktif, unit: d.unit || (App.me.cakupan === 'ALL' ? '' : undefined), status: d.status, gol: d.gol, jenis: d.jenis, akun: d.akun, verif: d.verif }; st.hal = 1; Layer.close(m); terapkan(el); };
    $('#ff-reset', m.el).onclick = () => { st.f = { aktif: 'Aktif' }; st.hal = 1; Layer.close(m); terapkan(el); };
  }

  function eksporPeg(rows) {
    eksporExcel('Daftar Pegawai ' + today(), { Pegawai: rows.map((p, i) => ({ No: i + 1, NIP: p.NIP, Nama: namaL(p), 'Status': p.Status_Kepegawaian, 'Pangkat/Gol': p.Pangkat_Gol, 'TMT Pangkat': p.TMT_Pangkat, Jabatan: p.Jabatan, 'Jenis Jabatan': p.Jenis_Jabatan, 'Unit Kerja': App.unitNama(p.Kode_Unit), 'Sub Unit': p.Sub_Unit, Pendidikan: p.Pendidikan_Terakhir, 'Tgl Lahir': p.Tgl_Lahir, 'TMT Pensiun': p.TMT_Pensiun, Email: p.Email, 'No HP': p.No_HP, 'Status Aktif': p.Status_Aktif })) });
  }
  function cetakPeg(rows) {
    cetak('Daftar Pegawai', '<h1>Daftar Pegawai</h1><h2>' + e(App.unitLabel()) + ' · dicetak ' + tgl(today()) + ' · ' + rows.length + ' pegawai</h2><table><thead><tr><th>No</th><th>NIP</th><th>Nama</th><th>Pangkat/Gol</th><th>Jabatan</th><th>Unit Kerja</th><th>Status</th></tr></thead><tbody>' +
      rows.map((p, i) => '<tr><td>' + (i + 1) + '</td><td>' + e(p.NIP) + '</td><td>' + e(namaL(p)) + '</td><td>' + e(p.Pangkat_Gol) + '</td><td>' + e(p.Jabatan) + '</td><td>' + e(App.unitNama(p.Kode_Unit)) + '</td><td>' + e(p.Status_Kepegawaian) + '</td></tr>').join('') + '</tbody></table>');
  }

  /* ---------- Usulan perubahan data & mutasi ---------- */
  async function bukaUsulan() {
    const m = drawer('Usulan Menunggu Keputusan', 'Perubahan data dari pegawai & usulan mutasi', '<div id="us-isi">' + skel(3) + '</div>', '', { lebar: true });
    const muat = async () => {
      const d = (await API.get('usulan.list', {}, { maxAge: 0 }).catch(() => [])).filter(u => u.Status === 'Menunggu');
      $('#us-isi', m.el).innerHTML = d.length ? d.map(u => '<div class="card pad-s" style="margin-bottom:12px"><div class="flex between"><div><b>' + e(u.nama) + '</b><div class="xs muted">' + e(u.NIP) + ' · ' + e(u.unitNama) + ' · ' + relatif(u.Diusulkan_Pada) + '</div></div><span class="pill ' + (u.Jenis === 'MUTASI' ? 'info' : 'warn') + '">' + (u.Jenis === 'MUTASI' ? 'Mutasi' : 'Perubahan data') + '</span></div>' +
        '<table class="tbl" style="margin:10px 0"><thead><tr><th>Data</th><th>Lama</th><th>Diusulkan</th></tr></thead><tbody>' + Object.keys(u.Data).map(k => '<tr><td class="b">' + e(k.replace(/_/g, ' ')) + '</td><td class="muted">' + e(k === 'Kode_Unit' ? App.unitNama(u.lama[k]) : u.lama[k] || '—') + '</td><td>' + e(k === 'Kode_Unit' ? App.unitNama(u.Data[k]) : u.Data[k]) + '</td></tr>').join('') + '</tbody></table>' +
        (u.Catatan ? '<div class="small muted">Catatan: ' + e(u.Catatan) + '</div>' : '') +
        (u.bolehPutus ? '<div class="flex" style="justify-content:flex-end;margin-top:8px"><button class="btn danger sm" data-tolak="' + u.ID + '">Tolak</button><button class="btn pri sm" data-setuju="' + u.ID + '">Setujui</button></div>' : '<div class="xs muted" style="text-align:right">Menunggu Super Admin</div>') + '</div>').join('') : kosong('Tidak ada usulan', 'Semua usulan sudah diputuskan.');
    };
    $('#us-isi', m.el).onclick = async ev => {
      const s = ev.target.closest('[data-setuju]'), t = ev.target.closest('[data-tolak]'); if (!s && !t) return;
      const cat = t ? await konfirmasi('Tolak usulan?', 'Pegawai akan menerima pemberitahuan.', { input: 'Alasan penolakan', wajib: true, ok: 'Tolak', bahaya: true }) : true;
      if (!cat) return;
      const r = await API.write('usulan.putus', { id: (s || t).dataset.setuju || (s || t).dataset.tolak, setuju: !!s, catatan: typeof cat === 'string' ? cat : '' });
      if (r.success) { toast(r.message); muat(); }
    };
    muat();
  }
  window.bukaUsulan = bukaUsulan;
})();

/* ---------- Formulir tambah / ubah pegawai ---------- */
const PegForm = {
  async buka(nip) {
    let p = {};
    if (nip) { const d = await API.get('peg.detail', { nip }).catch(() => null); if (!d) return; p = d.p; if (!d.bolehUbah) return toast('Anda tidak berhak mengubah data pegawai ini.', 'err'); }
    const baru = !nip, ref = App.ref, units = App.units();
    const pegList = API.ambilCache('peg.list', {});
    const atasanOps = pegList ? pegList.d.r.map(r => { const o = {}; pegList.d.h.forEach((k, i) => o[k] = r[i]); return o; }).filter(x => x.Status_Aktif === 'Aktif' && x.NIP !== nip).slice(0, 3000) : [];
    const pangkatOps = st => (ref.REF_PANGKAT_GOL || []).filter(x => String(x.Untuk_Status || '').split(',').includes(st || 'PNS')).map(x => [x.Kode, x.Pangkat + ' (' + x.Kode.replace('PPPK-', '') + ')']);
    const v = k => e(p[k] || '');
    const body = '<form id="pf" class="form-grid" autocomplete="off">' +
      '<div class="sec-h">Identitas</div>' +
      fld('NIP', '<input class="inp mono" name="NIP" inputmode="numeric" maxlength="18" value="' + v('NIP') + '" ' + (baru ? '' : 'readonly') + ' required>', { req: true, hint: baru ? 'Tanggal lahir, TMT CPNS, dan jenis kelamin terisi otomatis dari NIP.' : '' }) +
      fld('Nama (tanpa gelar)', '<input class="inp" name="Nama" value="' + v('Nama') + '" required>', { req: true }) +
      fld('Gelar depan', '<input class="inp" name="Gelar_Depan" value="' + v('Gelar_Depan') + '" placeholder="mis. Dr., Ir.">') +
      fld('Gelar belakang', '<input class="inp" name="Gelar_Belakang" value="' + v('Gelar_Belakang') + '" placeholder="mis. S.H., M.H.">') +
      fld('Tempat lahir', '<input class="inp" name="Tempat_Lahir" value="' + v('Tempat_Lahir') + '">') +
      fld('Tanggal lahir', '<input class="inp" type="date" name="Tgl_Lahir" value="' + v('Tgl_Lahir') + '">') +
      fld('Jenis kelamin', '<select class="sel" name="Jenis_Kelamin">' + opsi([['L', 'Laki-laki'], ['P', 'Perempuan']], p.Jenis_Kelamin, 'Pilih') + '</select>') +
      fld('Agama', '<select class="sel" name="Agama">' + opsi(['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu'], p.Agama, 'Pilih') + '</select>') +
      fld('NIK', '<input class="inp mono" name="NIK" inputmode="numeric" maxlength="16" value="' + (/\*/.test(p.NIK || '') ? '' : v('NIK')) + '" placeholder="' + (/\*/.test(p.NIK || '') ? e(p.NIK) : '16 digit') + '">', { full: true }) +
      '<div class="sec-h">Kepegawaian</div>' +
      fld('Status kepegawaian', '<select class="sel" name="Status_Kepegawaian" id="pf-st">' + opsi(['PNS', 'CPNS', 'PPPK'], p.Status_Kepegawaian || 'PNS') + '</select>', { req: true }) +
      fld('Unit kerja', '<select class="sel" name="Kode_Unit" ' + (!baru && !App.is('SA') ? 'disabled' : '') + '>' + opsi(units.map(u => [u.Kode_Unit, u.Nama_Unit]), p.Kode_Unit || App.unitAktif() || App.me.unit, 'Pilih unit') + '</select>', { req: true, hint: !baru && !App.is('SA') ? 'Pindah unit lewat usulan mutasi di halaman profil.' : '' }) +
      fld('TMT CPNS', '<input class="inp" type="date" name="TMT_CPNS" value="' + v('TMT_CPNS') + '">') + fld('TMT PNS', '<input class="inp" type="date" name="TMT_PNS" value="' + v('TMT_PNS') + '">') +
      fld('Pangkat / Golongan', '<select class="sel" name="Pangkat_Gol" id="pf-pg">' + opsi(pangkatOps(p.Status_Kepegawaian), p.Pangkat_Gol, 'Pilih') + '</select>') +
      fld('TMT pangkat', '<input class="inp" type="date" name="TMT_Pangkat" value="' + v('TMT_Pangkat') + '">') +
      fld('Jabatan', '<input class="inp" name="Jabatan" list="pf-jab" value="' + v('Jabatan') + '"><datalist id="pf-jab">' + (ref.REF_JABATAN || []).map(j => '<option value="' + e(j.Nama_Jabatan) + '">').join('') + '</datalist>', { hint: 'Pilih dari daftar agar BUP terhitung benar.' }) +
      fld('Jenis jabatan', '<select class="sel" name="Jenis_Jabatan">' + opsi(['Struktural', 'Fungsional', 'Pelaksana'], p.Jenis_Jabatan, 'Pilih') + '</select>') +
      fld('TMT jabatan', '<input class="inp" type="date" name="TMT_Jabatan" value="' + v('TMT_Jabatan') + '">') +
      fld('Sub unit (Bagian/Bidang/Seksi)', '<input class="inp" name="Sub_Unit" value="' + v('Sub_Unit') + '">') +
      fld('Atasan langsung', '<input class="inp" name="NIP_Atasan" list="pf-ats" value="' + v('NIP_Atasan') + '" placeholder="Ketik nama atau NIP"><datalist id="pf-ats">' + atasanOps.map(x => '<option value="' + e(x.NIP) + '">' + e(namaL(x) + ' — ' + (x.Jabatan || '')) + '</option>').join('') + '</datalist>', { full: true, hint: 'Atasan menerima pengajuan cuti pegawai ini.' }) +
      fld('Pendidikan terakhir', '<select class="sel" name="Pendidikan_Terakhir">' + opsi(['SD', 'SMP', 'SMA', 'SMK', 'D1', 'D2', 'D3', 'D4', 'S1', 'S2', 'S3'], p.Pendidikan_Terakhir, 'Pilih') + '</select>') +
      fld('Jurusan', '<input class="inp" name="Jurusan" value="' + v('Jurusan') + '">') +
      fld('Diklat jabatan', '<input class="inp" name="Diklat_Jabatan" value="' + v('Diklat_Jabatan') + '" placeholder="mis. PKA 2023">') +
      fld('TMT KGB terakhir', '<input class="inp" type="date" name="TMT_KGB_Terakhir" value="' + v('TMT_KGB_Terakhir') + '">') +
      fld('Gaji pokok', '<input class="inp mono" name="Gaji_Pokok" inputmode="numeric" value="' + (/•/.test(p.Gaji_Pokok || '') ? '' : v('Gaji_Pokok')) + '">') +
      fld('BUP (batas usia pensiun)', '<input class="inp" name="BUP" inputmode="numeric" value="' + v('BUP') + '" placeholder="otomatis dari jabatan">') +
      '<div class="sec-h">Kontak</div>' +
      fld('No. HP / WhatsApp', '<input class="inp mono" name="No_HP" inputmode="tel" value="' + v('No_HP') + '" placeholder="08…">') + fld('Email', '<input class="inp" type="email" name="Email" value="' + v('Email') + '">') +
      fld('Alamat', '<textarea class="ta" name="Alamat" style="min-height:70px">' + v('Alamat') + '</textarea>', { full: true }) + '</form>';
    const m = drawer(baru ? 'Tambah Pegawai' : 'Ubah Data Pegawai', baru ? 'Lengkapi data pegawai baru' : namaL(p), body, '<button class="btn" data-close>Batal</button><button class="btn pri" id="pf-ok">' + ic('check') + 'Simpan</button>', { lebar: true });
    const f = $('#pf', m.el);
    $('#pf-st', f).onchange = () => { $('#pf-pg', f).innerHTML = opsi(pangkatOps($('#pf-st', f).value), '', 'Pilih'); };
    $('[name=NIP]', f).oninput = ev => {
      const n = ev.target.value.replace(/\D/g, ''); ev.target.value = n; if (n.length !== 18) return;
      const lahir = n.slice(0, 4) + '-' + n.slice(4, 6) + '-' + n.slice(6, 8), tmt = n.slice(8, 12) + '-' + n.slice(12, 14) + '-01';
      if (!$('[name=Tgl_Lahir]', f).value) $('[name=Tgl_Lahir]', f).value = lahir;
      if (!$('[name=TMT_CPNS]', f).value) $('[name=TMT_CPNS]', f).value = tmt;
      if (!$('[name=Jenis_Kelamin]', f).value) $('[name=Jenis_Kelamin]', f).value = n[14] === '2' ? 'P' : 'L';
    };
    $('#pf-ok', m.el).onclick = async () => {
      const d = formData(f);
      if (!/^\d{18}$/.test(d.NIP)) return tandai(f, 'NIP', 'NIP harus 18 digit angka.');
      if (!d.Nama) return tandai(f, 'Nama', 'Nama wajib diisi.');
      if (baru && !d.Kode_Unit) return tandai(f, 'Kode_Unit', 'Pilih unit kerja.');
      if (!baru) { if (!d.NIK) delete d.NIK; if (!d.Gaji_Pokok) delete d.Gaji_Pokok; if (!App.is('SA')) delete d.Kode_Unit; if (/\*/.test(d.Email || '')) delete d.Email; if (/\*/.test(d.No_HP || '')) delete d.No_HP; }
      const b = $('#pf-ok', m.el); sibuk(b, true, 'Menyimpan…');
      const r = await API.write('peg.save', { mode: baru ? 'baru' : 'ubah', data: d });
      sibuk(b, false);
      if (r.success) { toast(r.message); Layer.close(m); if (baru) location.hash = '#/profil/' + d.NIP; }
    };
  }
};
function tandai(f, name, pesan) {
  const el = $('[name=' + name + ']', f); if (!el) return toast(pesan, 'err');
  el.classList.add('err'); const msg = el.closest('.fld') && $('.msg', el.closest('.fld')); if (msg) msg.textContent = pesan; el.focus();
  el.addEventListener('input', () => { el.classList.remove('err'); if (msg) msg.textContent = ''; }, { once: true });
}
window.PegForm = PegForm;
