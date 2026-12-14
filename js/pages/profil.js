/* Profil pegawai: identitas, riwayat (pangkat/jabatan/pendidikan/KGB), dokumen, cuti,
   foto, usulan perubahan data, mutasi, akun, saldo. */
'use strict';
(function () {
  const P = window.Pages || (window.Pages = {});
  const TABS = [['identitas', 'Identitas'], ['pangkat', 'Pangkat'], ['jabatan', 'Jabatan & Mutasi'], ['pendidikan', 'Pendidikan'], ['kgb', 'KGB'], ['dokumen', 'Dokumen'], ['cuti', 'Cuti']];
  const JENIS_DOK = { pangkat: 'SK Kenaikan Pangkat', jabatan: 'SK Jabatan', pendidikan: 'Ijazah', kgb: 'SK KGB' };
  let D = null, tab = 'identitas', nip = '', lihat = false;

  P.profil = {
    judul: 'Profil Pegawai',
    render(el, params, q) {
      nip = params[0] === 'me' || !params[0] ? App.me.nip : params[0]; tab = q.tab || 'identitas'; lihat = false;
      el.innerHTML = '<div id="pf-head">' + skel(1, 'sk-card" style="height:150px') + '</div><div class="tabs-card"><div class="tabs" id="pf-tabs"></div></div><div class="split"><div id="pf-main">' + skel(6) + '</div><div id="pf-side"></div></div>';
      API.watch('pg:prof', 'peg.detail', { nip }, d => { D = d; gambar(el); }, { onError: er => { el.innerHTML = '<div class="card">' + kosong('Data tidak dapat dibuka', er.message, '<a class="btn" href="#/pegawai">Kembali</a>') + '</div>'; } });
      el.onclick = ev => klik(ev, el);
    }
  };

  function gambar(el) {
    const p = D.p, self = p.NIP === App.me.nip;
    $('#pf-head', el).innerHTML = '<div class="card pad" style="margin-bottom:16px"><div class="flex wrap" style="gap:20px;align-items:center">' +
      '<button class="me-btn" data-a="foto" title="' + (self || D.bolehUbah ? 'Ganti foto' : '') + '" style="position:relative">' + av(p.NIP, p.Nama, p.Foto_Ver, 'xl') + ((self || D.bolehUbah) ? '<span class="ib" style="position:absolute;right:-4px;bottom:-4px;width:30px;height:30px;border-radius:50%">' + ic('camera', 's') + '</span>' : '') + '</button>' +
      '<div class="grow" style="min-width:240px"><div class="flex wrap"><h1 style="margin:0;font-size:26px;letter-spacing:-.02em">' + e(namaL(p)) + '</h1>' + (p.Status_Aktif === 'Aktif' ? '<span class="pill teal">Aktif</span>' : '<span class="pill bad">' + e(p.Status_Aktif) + '</span>') + '</div>' +
      '<div class="muted" style="font-size:15px;margin:4px 0 6px">' + e(p.Jabatan || '—') + '</div><div class="flex wrap small muted" style="gap:18px"><span class="flex">' + ic('idcard', 's') + '<span class="mono">' + e(p.NIP) + '</span></span><span class="flex">' + ic('pin', 's') + e(D.unitNama) + (p.Sub_Unit ? ' · ' + e(p.Sub_Unit) : '') + '</span><span class="flex">' + ic('user', 's') + e(p.Status_Kepegawaian) + ' · ' + e(D.pangkatLabel) + '</span></div></div>' +
      '<div class="flex wrap">' + (D.bolehUbah ? '<button class="btn" data-a="ubah">' + ic('edit', 's') + 'Ubah Data</button>' : self ? '<button class="btn" data-a="usul">' + ic('edit', 's') + 'Usulkan Perubahan</button>' : '') +
      ((self || D.bolehUbah) ? '<button class="btn pri" data-a="unggah">' + ic('upload', 's') + 'Unggah Dokumen</button>' : '') +
      '<button class="ib" data-a="lain" aria-label="Lainnya">' + ic('vdots') + '</button></div></div>' +
      (D.usulan.length ? '<div class="notice yl" style="margin-top:14px">' + ic('clock') + '<div>Ada ' + D.usulan.length + ' usulan ' + D.usulan.map(u => u.Jenis === 'MUTASI' ? 'mutasi' : 'perubahan data').join(', ') + ' yang menunggu keputusan.</div></div>' : '') + '</div>';
    $('#pf-tabs', el).innerHTML = TABS.map(t => '<button data-tab="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '">' + t[1] + (t[0] === 'dokumen' && D.dokumen.length ? ' <span class="pill gray" style="height:18px">' + D.dokumen.length + '</span>' : '') + '</button>').join('');
    gambarTab(el); gambarSisi(el); Foto.hydrate(el);
  }

  function gambarSisi(el) {
    const p = D.p, riw = [].concat(D.riwayat.pangkat.map(r => ({ t: r.TMT, j: App.pangkat(r.Pangkat_Gol), s: r.Jenis_KP || 'Kenaikan pangkat', sk: r.No_SK, f: r.File_ID })),
      D.riwayat.jabatan.map(r => ({ t: r.TMT, j: r.Jenis_Perubahan === 'Mutasi' ? 'Mutasi Unit Kerja' : r.Jabatan, s: r.Jenis_Perubahan === 'Mutasi' ? App.unitNama(r.Kode_Unit) : (r.Jenis_Jabatan || ''), sk: r.No_SK, f: r.File_ID })))
      .sort((a, b) => String(b.t).localeCompare(String(a.t))).slice(0, 4);
    if (!riw.length) {                                                       // belum ada riwayat: tampilkan dari data terkini
      if (p.TMT_Pangkat) riw.push({ t: p.TMT_Pangkat, j: D.pangkatLabel, s: 'Pangkat terkini', sk: '', f: '' });
      if (p.TMT_Jabatan) riw.push({ t: p.TMT_Jabatan, j: p.Jabatan, s: 'Jabatan terkini · ' + D.unitNama, sk: '', f: '' });
      if (p.TMT_CPNS) riw.push({ t: p.TMT_CPNS, j: 'Pengangkatan CPNS', s: p.Status_Kepegawaian, sk: '', f: '' });
      riw.sort((a, b) => String(b.t).localeCompare(String(a.t)));
    }
    const s = D.saldo || {};
    $('#pf-side', el).innerHTML = '<div class="card pad" style="margin-bottom:16px"><div class="card-h"><h3>Riwayat Singkat</h3><button class="link" data-tab="pangkat">Lihat Semua</button></div>' +
      (riw.length ? '<div class="tl">' + riw.map(r => '<div class="it"><span class="dt"></span><div><small>' + tgl(r.t) + '</small><b>' + e(r.j) + '</b><p>' + e(r.s) + '</p>' + (r.sk ? '<p class="xs muted">SK: ' + e(r.sk) + '</p>' : '') + (r.f ? '<span class="file-chip" data-file="' + e(r.f) + '">' + ic('file', 's') + 'Berkas SK</span>' : '') + '</div></div>').join('') + '</div>' : kosong('Belum ada riwayat')) + '</div>' +
      '<div class="card pad"><div class="stack-s">' +
      info('Masa kerja', D.masaKerja + ' tahun') + info('Usia', D.usia + ' tahun') + info('Batas usia pensiun', (p.BUP || '-') + ' tahun · TMT ' + tgl(p.TMT_Pensiun, true)) +
      info('Sisa cuti tahunan ' + (s.tahun || ''), (s.sisa != null ? s.sisa + ' hari' : '-') + (s.menunggu ? ' (' + s.menunggu + ' menunggu)' : '')) +
      info('Atasan langsung', D.atasan ? '<a class="link" href="#/profil/' + D.atasan.nip + '">' + e(D.atasan.nama) + '</a>' : '—') + info('Bawahan langsung', D.bawahan + ' pegawai') +
      (D.bolehUbah ? info('Akun login', D.punyaAkun ? '<span class="pill ok">Ada</span>' : '<span class="pill warn">Belum ada</span>') : '') + '</div></div>';
  }
  function info(l, v) { return '<div class="flex between" style="padding:6px 0;border-bottom:1px dashed var(--line)"><span class="muted small">' + e(l) + '</span><span class="b small" style="text-align:right">' + v + '</span></div>'; }

  function gambarTab(el) {
    const box = $('#pf-main', el), p = D.p;
    if (tab === 'identitas') {
      const kv = (l, v, opt) => '<div class="' + (opt && opt.full ? 'full' : '') + '"><div class="grow"><small>' + e(l) + '</small><b>' + (v || '—') + '</b></div>' + (opt && opt.eye ? '<button class="ib plain" data-a="lihat" aria-label="Tampilkan">' + ic(lihat ? 'eyeoff' : 'eye', 's') + '</button>' : '') + '</div>';
      const sens = k => { const v = String(p[k] || ''); if (!v) return '—'; return D.lihatSensitif && !lihat ? e(maskLokal(k, v)) : e(v); };
      box.innerHTML = '<div class="card pad"><div class="card-h"><h3>Data Kepegawaian</h3><span class="xs muted">Terakhir diperbarui: ' + tgl(String(p.Diubah_Pada).slice(0, 10), true) + '</span></div><div class="kv">' +
        kv('Nama Lengkap', e(namaL(p))) + kv('Jenis Kelamin', p.Jenis_Kelamin === 'P' ? 'Perempuan' : p.Jenis_Kelamin === 'L' ? 'Laki-laki' : '') +
        kv('Tempat, Tanggal Lahir', e([p.Tempat_Lahir, tgl(p.Tgl_Lahir)].filter(x => x && x !== '-').join(', '))) + kv('Status Kepegawaian', e(p.Status_Kepegawaian)) +
        kv('Agama', e(p.Agama)) + kv('TMT CPNS', tgl(p.TMT_CPNS)) + kv('Pangkat / Golongan', e(D.pangkatLabel) + '<div class="xs muted">TMT ' + tgl(p.TMT_Pangkat) + '</div>') + kv('TMT PNS', tgl(p.TMT_PNS)) +
        kv('Jabatan', e(p.Jabatan) + '<div class="xs muted">' + e(p.Jenis_Jabatan || '') + ' · TMT ' + tgl(p.TMT_Jabatan) + '</div>') + kv('Unit Kerja', e(D.unitNama) + (p.Sub_Unit ? '<div class="xs muted">' + e(p.Sub_Unit) + '</div>' : '')) +
        kv('Pendidikan Terakhir', e([p.Pendidikan_Terakhir, p.Jurusan].filter(Boolean).join(' – '))) + kv('Diklat Jabatan', e(p.Diklat_Jabatan)) +
        kv('KGB Terakhir', tgl(p.TMT_KGB_Terakhir) + (p.Gaji_Pokok && !/•/.test(p.Gaji_Pokok) ? '<div class="xs muted">Gaji pokok Rp ' + num(p.Gaji_Pokok) + '</div>' : '')) + kv('Batas Usia Pensiun', (p.BUP || '-') + ' tahun · TMT pensiun ' + tgl(p.TMT_Pensiun)) +
        kv('NIK', sens('NIK'), { eye: D.lihatSensitif }) + kv('No. HP', sens('No_HP'), { eye: D.lihatSensitif }) + kv('Email', sens('Email')) + kv('Alamat', sens('Alamat'), { full: true, eye: D.lihatSensitif }) + '</div></div>';
      return;
    }
    if (TABS.slice(1, 5).some(t => t[0] === tab)) {
      const rows = D.riwayat[tab] || [];
      const isi = r => tab === 'pangkat' ? ['Pangkat ' + App.pangkat(r.Pangkat_Gol), (r.Jenis_KP || '') + (r.Pejabat_Penetap ? ' · ' + r.Pejabat_Penetap : ''), r.TMT]
        : tab === 'jabatan' ? [r.Jenis_Perubahan === 'Mutasi' ? 'Mutasi ke ' + App.unitNama(r.Kode_Unit) : r.Jabatan, [r.Jabatan && r.Jenis_Perubahan === 'Mutasi' ? r.Jabatan : '', r.Jenis_Jabatan, App.unitNama(r.Kode_Unit), r.Sub_Unit, r.Jenis_Perubahan].filter(Boolean).join(' · '), r.TMT]
          : tab === 'pendidikan' ? [r.Jenjang + (r.Jurusan ? ' ' + r.Jurusan : ''), (r.Institusi || '') + (r.No_Ijazah ? ' · Ijazah ' + r.No_Ijazah : '') + (r.Diakui_KP === 'YA' ? ' · diakui untuk KP' : ''), r.Tahun_Lulus ? r.Tahun_Lulus + '-01-01' : '']
            : ['KGB ' + (r.Gaji_Baru ? 'Rp ' + num(r.Gaji_Baru) : ''), (r.Gaji_Lama ? 'dari Rp ' + num(r.Gaji_Lama) : '') + (r.Masa_Kerja_Golongan ? ' · MKG ' + r.Masa_Kerja_Golongan : ''), r.TMT_KGB];
      box.innerHTML = '<div class="card pad"><div class="card-h"><h3>Riwayat ' + e(TABS.find(t => t[0] === tab)[1]) + '</h3>' + (D.bolehUbah ? '<button class="btn pri sm" data-a="riw-add">' + ic('plus', 's') + 'Tambah</button>' : '') + '</div>' +
        (rows.length ? '<div class="tl">' + rows.map(r => { const x = isi(r); return '<div class="it"><span class="dt"></span><div><div class="flex between"><small>' + (tab === 'pendidikan' ? 'Lulus ' + e(r.Tahun_Lulus || '') : tgl(x[2])) + '</small>' + (D.bolehUbah ? '<span class="flex"><button class="ib plain" style="width:28px;height:28px" data-a="riw-ed" data-id="' + e(r.ID) + '" aria-label="Ubah">' + ic('edit', 's') + '</button><button class="ib plain" style="width:28px;height:28px" data-a="riw-del" data-id="' + e(r.ID) + '" aria-label="Hapus">' + ic('trash', 's') + '</button></span>' : '') + '</div><b>' + e(x[0]) + '</b><p>' + e(x[1]) + '</p>' + (r.No_SK ? '<p class="xs muted">SK: ' + e(r.No_SK) + (r.Tgl_SK ? ' · ' + tgl(r.Tgl_SK, true) : '') + '</p>' : '') + (r.File_ID ? '<span class="file-chip" data-file="' + e(r.File_ID) + '">' + ic('file', 's') + 'Berkas</span>' : '') + '</div></div>'; }).join('') + '</div>' : kosong('Belum ada riwayat', D.bolehUbah ? 'Tambahkan riwayat beserta berkas SK-nya.' : '')) + '</div>';
      return;
    }
    if (tab === 'dokumen') {
      const wajib = (App.ref.REF_JENIS_DOKUMEN || []).filter(j => j.Wajib === 'YA' && j.Aktif !== 'TIDAK').map(j => j.Nama), punya = new Set(D.dokumen.filter(x => x.Status_Verifikasi !== 'Ditolak').map(x => x.Jenis_Dokumen));
      const persen = wajib.length ? Math.round(wajib.filter(w => punya.has(w)).length / wajib.length * 100) : 100;
      box.innerHTML = '<div class="card pad"><div class="card-h"><div><h3>Dokumen Pegawai</h3><p>Kelengkapan dokumen wajib: ' + persen + '%</p></div>' + ((p.NIP === App.me.nip || D.bolehUbah) ? '<button class="btn pri sm" data-a="unggah">' + ic('upload', 's') + 'Unggah</button>' : '') + '</div>' +
        '<div class="prog ' + (persen >= 100 ? 'ok' : '') + '" style="margin-bottom:12px"><i style="width:' + persen + '%"></i></div>' +
        '<div class="flex wrap" style="margin-bottom:16px">' + wajib.map(w => '<span class="pill ' + (punya.has(w) ? 'ok' : 'gray') + '">' + (punya.has(w) ? '✓ ' : '') + e(w) + '</span>').join('') + '</div>' +
        (D.dokumen.length ? '<div class="tblw"><table class="tbl cardify"><thead><tr><th>Jenis</th><th>Nomor</th><th>Berlaku s.d.</th><th>Status</th><th></th></tr></thead><tbody>' + D.dokumen.map(x => '<tr><td data-l="Jenis"><b>' + e(x.Jenis_Dokumen) + '</b><div class="xs muted">' + e(x.Nama_File) + '</div></td><td data-l="Nomor">' + e(x.Nomor || '—') + '</td><td data-l="Berlaku">' + (x.Tgl_Berakhir ? tgl(x.Tgl_Berakhir, true) : '—') + '</td><td>' + pillDok(x.Status_Verifikasi) + '</td><td class="right"><button class="btn sm" data-dok="' + e(x.ID) + '">' + ic('eye', 's') + 'Buka</button></td></tr>').join('') + '</tbody></table></div>' : kosong('Belum ada dokumen')) + '</div>';
      return;
    }
    if (tab === 'cuti') {
      const s = D.saldo || {};
      box.innerHTML = '<div class="card pad"><div class="card-h"><div><h3>Cuti</h3><p>Saldo cuti tahunan ' + (s.tahun || '') + '</p></div>' + (D.bolehUbah ? '<button class="btn sm" data-a="saldo">' + ic('sliders', 's') + 'Atur Saldo</button>' : '') + '</div>' +
        '<div class="grid g4 keep2" style="margin-bottom:16px">' + [['Hak tahun ini', s.hak], ['Sisa N-1', s.n1], ['Sisa N-2', s.n2], ['Sisa total', s.sisa]].map(x => '<div class="panel"><div class="xs muted">' + x[0] + '</div><div class="bb" style="font-size:20px">' + (x[1] == null ? '-' : x[1]) + '</div></div>').join('') + '</div>' +
        (D.cuti.length ? '<div class="tblw"><table class="tbl cardify"><thead><tr><th>Jenis</th><th>Tanggal</th><th class="num">Hari</th><th>Status</th></tr></thead><tbody>' + D.cuti.map(c => '<tr><td><b>' + e(App.jenisCuti(c.Jenis_Cuti).Nama) + '</b><div class="xs muted">' + e(c.Alasan || '') + '</div></td><td data-l="Tanggal">' + tgl(c.Tgl_Mulai, true) + ' – ' + tgl(c.Tgl_Selesai, true) + '</td><td class="num" data-l="Hari">' + e(c.Jumlah_Hari) + '</td><td>' + pillCuti(c.Status) + '</td></tr>').join('') + '</tbody></table></div>' : kosong('Belum ada riwayat cuti')) + '</div>';
    }
  }
  function maskLokal(k, v) { if (k === 'No_HP') return v.slice(0, 4) + '-••••-' + v.slice(-4); if (k === 'NIK') return v.slice(0, 4) + '••••••••' + v.slice(-4); if (k === 'Alamat') return v.slice(0, 8) + '•••'; return v; }
  window.pillDok = s => s === 'Disetujui' ? '<span class="pill ok">Terverifikasi</span>' : s === 'Ditolak' ? '<span class="pill bad">Ditolak</span>' : '<span class="pill warn">Menunggu</span>';

  async function klik(ev, el) {
    const t = ev.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; $$('#pf-tabs button', el).forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); gambarTab(el); return; }
    const f = ev.target.closest('[data-file]'); if (f) { const d = D.dokumen.find(x => x.File_ID === f.dataset.file); if (d) return bukaDok(d.ID); return toast('Berkas tidak ditemukan di arsip.', 'warn'); }
    const dk = ev.target.closest('[data-dok]'); if (dk) return bukaDok(dk.dataset.dok);
    const a = ev.target.closest('[data-a]'); if (!a) return;
    const act = a.dataset.a, p = D.p;
    if (act === 'lihat') { lihat = !lihat; return gambarTab(el); }
    if (act === 'ubah') return PegForm.buka(p.NIP);
    if (act === 'unggah') return DokForm.buka(p.NIP);
    if (act === 'usul') return formUsul();
    if (act === 'foto') return gantiFoto();
    if (act === 'riw-add') return formRiwayat(tab);
    if (act === 'riw-ed') return formRiwayat(tab, D.riwayat[tab].find(r => r.ID === a.dataset.id));
    if (act === 'riw-del') { if (await konfirmasi('Hapus riwayat ini?', 'Data terkini pegawai akan menyesuaikan riwayat terbaru yang tersisa.', { ok: 'Hapus', bahaya: true })) { const r = await API.write('peg.riwayatDel', { jenis: tab, id: a.dataset.id }); if (r.success) toast(r.message); } return; }
    if (act === 'saldo') return formSaldo();
    if (act === 'lain') {
      const it = [{ t: 'Cetak Profil', ic: 'print', fn: cetakProfil }];
      if (D.bolehUbah) it.push('-', { t: 'Usulkan Mutasi', ic: 'move', fn: formMutasi }, { t: D.punyaAkun ? 'Atur Ulang Sandi' : 'Buat Akun Login', ic: 'key', fn: akun }, { t: 'Atur Saldo Cuti', ic: 'sliders', fn: formSaldo },
        { t: 'Ubah Status Kepegawaian', ic: 'ban', bahaya: true, fn: formStatus });
      if (App.is('ADMIN') && !D.bolehUbah) it.push({ t: 'Di luar unit Anda', ic: 'lock' });
      Menu.open(a, it);
    }
  }
  async function bukaDok(id) { toast('Membuka berkas…', 'info'); const r = await API.call('dok.download', { id }); if (r.success) unduhB64(r.data.b64, r.data.name, r.data.mime); }
  function gantiFoto() {
    if (D.p.NIP !== App.me.nip && !D.bolehUbah) return;
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
    i.onchange = async () => {
      if (!i.files[0]) return;
      try { const thumb = await kecilkanFoto(i.files[0], 160); toast('Mengunggah foto…', 'info'); const r = await API.write('peg.foto', { nip: D.p.NIP, thumb }); if (r.success) { Foto.put(D.p.NIP, r.data.ver, thumb); toast('Foto diperbarui.'); if (D.p.NIP === App.me.nip) App.me.fotoVer = r.data.ver; } }
      catch (er) { toast('Foto tidak dapat dibaca.', 'err'); }
    };
    i.click();
  }
  function formUsul() {
    const p = D.p, F = [['Alamat', 'Alamat', 'ta'], ['No_HP', 'No. HP / WhatsApp'], ['Email', 'Email'], ['NIK', 'NIK'], ['Agama', 'Agama'], ['Tempat_Lahir', 'Tempat lahir'], ['Pendidikan_Terakhir', 'Pendidikan terakhir'], ['Jurusan', 'Jurusan'], ['Gelar_Depan', 'Gelar depan'], ['Gelar_Belakang', 'Gelar belakang']];
    const m = drawer('Usulkan Perubahan Data', 'Usulan diperiksa admin kepegawaian unit sebelum diterapkan', '<form id="uf" class="form-grid">' + F.map(f => fld(f[1], f[2] === 'ta' ? '<textarea class="ta" name="' + f[0] + '">' + e(p[f[0]] || '') + '</textarea>' : '<input class="inp" name="' + f[0] + '" value="' + e(p[f[0]] || '') + '">', { full: f[2] === 'ta' })).join('') +
      fld('Catatan untuk admin', '<input class="inp" name="_catatan" placeholder="mis. pindah alamat, lampiran ijazah sudah diunggah">', { full: true }) + '</form>',
      '<button class="btn" data-close>Batal</button><button class="btn pri" id="uf-ok">Kirim Usulan</button>');
    $('#uf-ok', m.el).onclick = async () => { const d = formData(m.el), cat = d._catatan; delete d._catatan; const r = await API.write('usulan.buat', { jenis: 'DATA', nip: p.NIP, data: d, catatan: cat }); if (r.success) { toast(r.message); Layer.close(m); } };
  }
  function formMutasi() {
    const p = D.p, units = (App.ref.REF_UNIT_KERJA || []).filter(u => u.Kode_Unit !== p.Kode_Unit);
    const m = drawer('Usulan Mutasi', namaL(p) + ' · dari ' + App.unitNama(p.Kode_Unit), '<form id="mf" class="form-grid">' +
      fld('Unit kerja tujuan', '<select class="sel" name="Kode_Unit">' + opsi(units.map(u => [u.Kode_Unit, u.Nama_Unit]), '', 'Pilih') + '</select>', { req: true, full: true }) +
      fld('Jabatan baru', '<input class="inp" name="Jabatan" list="mf-jab" value="' + e(p.Jabatan || '') + '"><datalist id="mf-jab">' + (App.ref.REF_JABATAN || []).map(j => '<option value="' + e(j.Nama_Jabatan) + '">').join('') + '</datalist>', { full: true }) +
      fld('Sub unit', '<input class="inp" name="Sub_Unit">') + fld('TMT mutasi', '<input class="inp" type="date" name="TMT" value="' + today() + '">', { req: true }) +
      fld('Nomor SK', '<input class="inp" name="No_SK">') + fld('NIP atasan baru (opsional)', '<input class="inp" name="NIP_Atasan" inputmode="numeric">') +
      fld('Catatan', '<input class="inp" name="_catatan">', { full: true }) +
      (App.is('SA') ? '<label class="flex full"><input type="checkbox" class="cbx" name="_langsung"> Eksekusi langsung (Super Admin)</label>' : '<div class="notice full">' + ic('info') + '<div>Mutasi antarunit diputuskan oleh Super Admin (Kepegawaian Kanwil).</div></div>') + '</form>',
      '<button class="btn" data-close>Batal</button><button class="btn pri" id="mf-ok">Kirim</button>');
    $('#mf-ok', m.el).onclick = async () => {
      const d = formData(m.el); if (!d.Kode_Unit) return toast('Pilih unit tujuan.', 'err');
      const r = await API.write('usulan.buat', { jenis: 'MUTASI', nip: p.NIP, data: d, catatan: d._catatan, langsung: d._langsung });
      if (r.success) { toast(r.message); Layer.close(m); }
    };
  }
  async function akun() {
    const p = D.p;
    if (!D.punyaAkun) {
      const m = drawer('Buat Akun Login', namaL(p), '<form class="stack">' + fld('Peran', '<div class="stack-s">' + ['PEGAWAI', 'PIMPINAN'].concat(App.is('SA') ? ['ADMIN', 'SA'] : []).map(r => '<label class="flex"><input type="checkbox" class="cbx" name="r_' + r + '" ' + (r === 'PEGAWAI' ? 'checked disabled' : '') + '>' + e(App.peranLabel[r] || r) + '</label>').join('') + '</div>') +
        (App.is('SA') ? fld('Cakupan data', '<select class="sel" name="cakupan">' + opsi([[p.Kode_Unit, App.unitNama(p.Kode_Unit) + ' saja'], ['ALL', 'Semua unit']], p.Kode_Unit) + '</select>') : '') +
        (App.setting.NOTIF_WA_AKTIF === 'YA' ? '<label class="flex"><input type="checkbox" class="cbx" name="kirim"> Kirim sandi sementara lewat WhatsApp</label>' : '') + '</form>',
        '<button class="btn" data-close>Batal</button><button class="btn pri" id="ak-ok">Buat Akun</button>');
      $('#ak-ok', m.el).onclick = async () => { const d = formData(m.el); const peran = ['PEGAWAI'].concat(['PIMPINAN', 'ADMIN', 'SA'].filter(r => d['r_' + r])); const r = await API.write('user.save', { nip: p.NIP, peran, cakupan: d.cakupan, kirimNotif: d.kirim }); if (r.success) { Layer.close(m); tampilSandi([{ nip: p.NIP, nama: namaL(p), sandi: r.data.sandi }]); } };
    } else {
      if (!await konfirmasi('Atur ulang kata sandi?', 'Sandi sementara baru akan dibuat dan semua sesi login pegawai ini berakhir.', { ok: 'Atur ulang' })) return;
      const r = await API.write('user.resetSandi', { nip: p.NIP });
      if (r.success) tampilSandi([{ nip: p.NIP, nama: namaL(p), sandi: r.data.sandi }]);
    }
  }
  function formSaldo() {
    const s = D.saldo || {}, y = s.tahun || new Date().getFullYear();
    const m = drawer('Atur Saldo Cuti ' + y, namaL(D.p), '<form class="form-grid">' + fld('Hak tahun ini', '<input class="inp" name="Hak_N" inputmode="numeric" value="' + (s.hakDasar != null ? s.hakDasar : '') + '">') + fld('Sisa N-1', '<input class="inp" name="Sisa_N1" inputmode="numeric" value="' + (s.n1 || 0) + '">') +
      fld('Sisa N-2', '<input class="inp" name="Sisa_N2" inputmode="numeric" value="' + (s.n2 || 0) + '">') + fld('Sudah terpakai', '<input class="inp" name="Terpakai" inputmode="numeric" value="' + (s.terpakai || 0) + '">') +
      fld('Penyesuaian (+/−)', '<input class="inp" name="Penyesuaian" value="' + (s.penyesuaian || 0) + '">') + fld('Alasan penyesuaian', '<input class="inp" name="catatan" placeholder="mis. saldo awal dari catatan manual">', { req: true, full: true }) + '</form>',
      '<button class="btn" data-close>Batal</button><button class="btn pri" id="sl-ok">Simpan</button>');
    $('#sl-ok', m.el).onclick = async () => { const d = formData(m.el); if (!d.catatan) return toast('Alasan wajib diisi.', 'err'); const r = await API.write('saldo.atur', Object.assign({ nip: D.p.NIP, tahun: y }, d)); if (r.success) { toast(r.message); Layer.close(m); } };
  }
  async function formStatus() {
    const m = modal('<h2>Ubah status kepegawaian</h2><p class="muted small">Pegawai nonaktif tidak dihapus; riwayatnya tetap tersimpan dan akun loginnya dinonaktifkan.</p><div class="fld" style="margin-top:12px"><select class="sel" id="st-v">' + opsi(['Aktif', 'Pensiun', 'Mutasi Keluar', 'Meninggal', 'Berhenti'], D.p.Status_Aktif) + '</select></div><div class="mf"><button class="btn" data-close>Batal</button><button class="btn danger" id="st-ok">Simpan</button></div>');
    $('#st-ok', m.el).onclick = async () => { const r = await API.write('peg.status', { nips: [D.p.NIP], status: $('#st-v', m.el).value }); if (r.success) { toast(r.message); Layer.close(m); } };
  }
  function formRiwayat(jenis, row) {
    row = row || {}; const v = k => e(row[k] || '');
    const pangkatOps = (App.ref.REF_PANGKAT_GOL || []).map(x => [x.Kode, x.Pangkat + ' (' + x.Kode.replace('PPPK-', '') + ')']);
    const F = {
      pangkat: fld('Pangkat / Golongan', '<select class="sel" name="Pangkat_Gol">' + opsi(pangkatOps, row.Pangkat_Gol, 'Pilih') + '</select>', { req: true }) + fld('TMT', '<input class="inp" type="date" name="TMT" value="' + v('TMT') + '">', { req: true }) +
        fld('Jenis kenaikan', '<select class="sel" name="Jenis_KP">' + opsi(['Reguler', 'Pilihan (Jabatan Struktural)', 'Pilihan (Jabatan Fungsional)', 'Penyesuaian Ijazah', 'Prestasi', 'Pengabdian', 'Data awal'], row.Jenis_KP, 'Pilih') + '</select>') + fld('Pejabat penetap', '<input class="inp" name="Pejabat_Penetap" value="' + v('Pejabat_Penetap') + '">'),
      jabatan: fld('Jabatan', '<input class="inp" name="Jabatan" list="rj-jab" value="' + v('Jabatan') + '"><datalist id="rj-jab">' + (App.ref.REF_JABATAN || []).map(j => '<option value="' + e(j.Nama_Jabatan) + '">').join('') + '</datalist>', { req: true, full: true }) +
        fld('Jenis jabatan', '<select class="sel" name="Jenis_Jabatan">' + opsi(['Struktural', 'Fungsional', 'Pelaksana'], row.Jenis_Jabatan, 'Pilih') + '</select>') + fld('TMT', '<input class="inp" type="date" name="TMT" value="' + v('TMT') + '">', { req: true }) +
        fld('Unit kerja', '<select class="sel" name="Kode_Unit" ' + (App.is('SA') ? '' : 'disabled') + '>' + opsi((App.ref.REF_UNIT_KERJA || []).map(u => [u.Kode_Unit, u.Nama_Unit]), row.Kode_Unit || D.p.Kode_Unit) + '</select>') + fld('Sub unit', '<input class="inp" name="Sub_Unit" value="' + v('Sub_Unit') + '">') +
        fld('Jenis perubahan', '<select class="sel" name="Jenis_Perubahan">' + opsi(['Pengangkatan', 'Promosi', 'Rotasi', 'Mutasi', 'Pemberhentian', 'Perubahan data'], row.Jenis_Perubahan || 'Pengangkatan') + '</select>'),
      pendidikan: fld('Jenjang', '<select class="sel" name="Jenjang">' + opsi(['SD', 'SMP', 'SMA', 'SMK', 'D1', 'D2', 'D3', 'D4', 'S1', 'S2', 'S3'], row.Jenjang, 'Pilih') + '</select>', { req: true }) + fld('Jurusan', '<input class="inp" name="Jurusan" value="' + v('Jurusan') + '">') +
        fld('Institusi', '<input class="inp" name="Institusi" value="' + v('Institusi') + '">', { full: true }) + fld('Tahun lulus', '<input class="inp" name="Tahun_Lulus" inputmode="numeric" maxlength="4" value="' + v('Tahun_Lulus') + '">', { req: true }) + fld('No. ijazah', '<input class="inp" name="No_Ijazah" value="' + v('No_Ijazah') + '">') +
        '<label class="flex full"><input type="checkbox" class="cbx" name="Diakui_KP" ' + (row.Diakui_KP === 'YA' ? 'checked' : '') + '> Diakui untuk kenaikan pangkat</label>',
      kgb: fld('TMT KGB', '<input class="inp" type="date" name="TMT_KGB" value="' + v('TMT_KGB') + '">', { req: true }) + fld('Masa kerja golongan', '<input class="inp" name="Masa_Kerja_Golongan" value="' + v('Masa_Kerja_Golongan') + '" placeholder="mis. 10 th 0 bl">') +
        fld('Gaji pokok lama', '<input class="inp mono" name="Gaji_Lama" inputmode="numeric" value="' + v('Gaji_Lama') + '">') + fld('Gaji pokok baru', '<input class="inp mono" name="Gaji_Baru" inputmode="numeric" value="' + v('Gaji_Baru') + '">')
    };
    const m = drawer((row.ID ? 'Ubah' : 'Tambah') + ' Riwayat ' + TABS.find(t => t[0] === jenis)[1], namaL(D.p), '<form id="rf" class="form-grid">' + F[jenis] +
      (jenis !== 'pendidikan' ? fld('Nomor SK', '<input class="inp" name="No_SK" value="' + v('No_SK') + '">') + fld('Tanggal SK', '<input class="inp" type="date" name="Tgl_SK" value="' + v('Tgl_SK') + '">') : '') +
      '<div class="full">' + dropzone('rf-drop', 'Lampirkan ' + JENIS_DOK[jenis] + ' (opsional)') + '</div></form>',
      '<button class="btn" data-close>Batal</button><button class="btn pri" id="rf-ok">Simpan</button>');
    const dz = pasangDrop(m.el, 'rf-drop');
    $('#rf-ok', m.el).onclick = async () => {
      const d = formData(m.el); if (jenis === 'pendidikan') d.Diakui_KP = d.Diakui_KP ? 'YA' : 'TIDAK';
      if (row.ID) d.ID = row.ID; if (!App.is('SA')) delete d.Kode_Unit;
      let file; try { file = await dz.ambil(); } catch (er) { return toast(er.message, 'err'); }
      const b = $('#rf-ok', m.el); sibuk(b, true, 'Menyimpan…');
      const r = await API.write('peg.riwayatSave', { jenis, nip: D.p.NIP, row: d });
      if (r.success && file) await API.write('dok.upload', { nip: D.p.NIP, jenis: JENIS_DOK[jenis], nomor: d.No_SK || d.No_Ijazah || '', tglTerbit: d.Tgl_SK || '', file, riwayat: { jenis, id: r.data.id } });
      sibuk(b, false);
      if (r.success) { toast(r.message); Layer.close(m); }
    };
  }
  function cetakProfil() {
    const p = D.p, riw = D.riwayat;
    cetak('Profil ' + namaL(p), '<h1>' + e(namaL(p)) + '</h1><h2>NIP ' + e(p.NIP) + ' · ' + e(D.unitNama) + '</h2><table><tbody>' +
      [['Jabatan', p.Jabatan], ['Pangkat/Gol', D.pangkatLabel + ' (TMT ' + tgl(p.TMT_Pangkat) + ')'], ['Status', p.Status_Kepegawaian], ['Tempat, Tgl Lahir', (p.Tempat_Lahir || '') + ', ' + tgl(p.Tgl_Lahir)], ['TMT CPNS', tgl(p.TMT_CPNS)], ['Pendidikan', (p.Pendidikan_Terakhir || '') + ' ' + (p.Jurusan || '')], ['BUP / TMT Pensiun', p.BUP + ' th / ' + tgl(p.TMT_Pensiun)]].map(r => '<tr><th style="width:30%">' + e(r[0]) + '</th><td>' + e(r[1]) + '</td></tr>').join('') + '</tbody></table>' +
      '<h2 style="margin-top:14px">Riwayat Pangkat</h2><table><thead><tr><th>Pangkat</th><th>TMT</th><th>No SK</th></tr></thead><tbody>' + riw.pangkat.map(r => '<tr><td>' + e(App.pangkat(r.Pangkat_Gol)) + '</td><td>' + tgl(r.TMT) + '</td><td>' + e(r.No_SK || '') + '</td></tr>').join('') + '</tbody></table>' +
      '<h2 style="margin-top:14px">Riwayat Jabatan</h2><table><thead><tr><th>Jabatan</th><th>Unit</th><th>TMT</th><th>No SK</th></tr></thead><tbody>' + riw.jabatan.map(r => '<tr><td>' + e(r.Jabatan) + '</td><td>' + e(App.unitNama(r.Kode_Unit)) + '</td><td>' + tgl(r.TMT) + '</td><td>' + e(r.No_SK || '') + '</td></tr>').join('') + '</tbody></table>');
  }
})();
