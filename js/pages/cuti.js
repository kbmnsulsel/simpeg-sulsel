/* Cuti & Izin (pegawai), Persetujuan (atasan & kepegawaian), Kalender Cuti, formulir pengajuan. */
'use strict';
(function () {
  const P = window.Pages || (window.Pages = {});

  /* ---------- Cuti & Izin ---------- */
  P.cuti = {
    judul: 'Cuti & Izin',
    boleh: () => App.pegawaiTerhubung,
    render(el) {
      el.innerHTML = '<div class="page-h"><div><h1>Cuti & Izin</h1><p>Kelola saldo cuti, ajukan permohonan baru, dan pantau status persetujuan Anda.</p></div><button class="btn pri" id="ct-aj">' + ic('plus') + 'Ajukan Cuti</button></div><div id="ct-isi"><div class="grid g3">' + skel(3, 'sk-card" style="height:170px') + '</div></div>';
      $('#ct-aj', el).onclick = () => CutiForm.buka();
      let data = null;
      const gambar = () => {
        const box = $('#ct-isi', el), s = data.saldo || {}, pk = data.terpakaiPerJenis || {};
        box.innerHTML = '<div class="grid g3" style="margin-bottom:24px">' +
          '<div class="card pad"><div class="card-h"><div><div class="xs muted b" style="letter-spacing:.08em">SALDO TERSEDIA</div><h3 style="font-size:18px;margin-top:8px">Cuti Tahunan — Sisa ' + (s.sisa || 0) + ' Hari</h3></div><span class="ic yl" style="width:44px;height:44px;border-radius:10px;display:grid;place-items:center">' + ic('calcheck') + '</span></div>' +
          '<div class="flex wrap" style="border-top:1px solid var(--line);padding-top:12px"><span class="tag-gray">N: <b>' + (s.sisaN || 0) + '</b></span><span class="tag-gray">N-1: <b>' + (s.sisaN1 || 0) + '</b></span><span class="tag-gray">N-2: <b>' + (s.sisaN2 || 0) + '</b></span>' + (s.menunggu ? '<span class="pill wait">' + s.menunggu + ' hari menunggu</span>' : '') + '</div></div>' +
          '<div class="card pad"><div class="card-h"><div><div class="xs muted b" style="letter-spacing:.08em">KETENTUAN KHUSUS</div><h3 style="font-size:18px;margin-top:8px">Cuti Sakit</h3></div><span class="ic teal" style="width:44px;height:44px;border-radius:10px;display:grid;place-items:center">' + ic('plus') + '</span></div><div class="flex between small" style="border-top:1px solid var(--line);padding-top:12px"><span class="muted">Terpakai tahun ini: <b style="color:var(--tx)">' + (pk.CS || 0) + ' Hari</b></span><span style="color:var(--teal)" class="b">Wajib surat dokter</span></div></div>' +
          '<div class="card pad"><div class="card-h"><div><div class="xs muted b" style="letter-spacing:.08em">MAKSIMAL 1 BULAN</div><h3 style="font-size:18px;margin-top:8px">Cuti Alasan Penting</h3></div><span class="ic gray" style="width:44px;height:44px;border-radius:10px;display:grid;place-items:center">' + ic('users') + '</span></div><div class="flex between small" style="border-top:1px solid var(--line);padding-top:12px"><span class="muted">Terpakai tahun ini: <b style="color:var(--tx)">' + (pk.CAP || 0) + ' Hari</b></span><span>Tersedia</span></div></div></div>' +
          '<div class="flex between" style="margin-bottom:12px"><h2 style="font-size:18px;margin:0">Daftar Pengajuan Cuti Saya</h2><span class="small muted">' + data.pengajuan.length + ' pengajuan</span></div>' +
          (data.pengajuan.length ? '<div class="stack">' + data.pengajuan.map(kartu).join('') + '</div>' : '<div class="card">' + kosong('Belum ada pengajuan cuti', 'Ajukan cuti dan pantau persetujuannya di sini.', '<button class="btn pri" onclick="CutiForm.buka()">' + ic('plus') + 'Ajukan Cuti</button>') + '</div>');
      };
      const kartu = c => '<div class="card pad"><div class="flex wrap" style="gap:20px;align-items:flex-start"><div class="grow" style="min-width:220px"><div class="flex wrap"><b style="font-size:16px">' + e(c.jenisNama) + '</b>' + pillCuti(c.Status) + (c.No_Surat ? '<span class="xs muted mono">' + e(c.No_Surat) + '</span>' : '') + '</div>' +
        '<div class="flex muted small" style="margin-top:8px">' + ic('cal', 's') + tgl(c.Tgl_Mulai) + ' – ' + tgl(c.Tgl_Selesai) + '</div><div class="flex muted small" style="margin-top:4px">' + ic('clock', 's') + c.Jumlah_Hari + ' Hari' + (App.jenisCuti(c.Jenis_Cuti).Satuan === 'KALENDER' ? '' : ' Kerja') + '</div>' +
        ((c.Catatan_Kepegawaian || c.Catatan_Atasan) && !/^MENUNGGU/.test(c.Status) ? '<div class="small" style="margin-top:6px;color:' + (/DITOLAK/.test(c.Status) ? 'var(--bad)' : 'var(--tx2)') + '">“' + e(c.Catatan_Kepegawaian || c.Catatan_Atasan) + '”</div>' : '') + '</div>' +
        '<div class="stack-s" style="justify-items:end">' + langkahCuti(c) + '<div class="flex">' + (c.adaSurat ? '<button class="btn sm" data-surat="' + c.ID_Cuti + '">' + ic('dl', 's') + 'Unduh Surat</button>' : '') + (/^MENUNGGU/.test(c.Status) ? '<button class="btn sm danger" data-batal="' + c.ID_Cuti + '">Batalkan</button>' : '') + '</div></div></div></div>';
      API.watch('pg:cuti', 'cuti.saya', {}, d => { data = d; gambar(); });
      el.onclick = async ev => {
        const s = ev.target.closest('[data-surat]'); if (s) return unduhSurat(s.dataset.surat);
        const b = ev.target.closest('[data-batal]');
        if (b && await konfirmasi('Batalkan pengajuan?', 'Pengajuan yang dibatalkan tidak dapat diaktifkan kembali.', { ok: 'Batalkan', bahaya: true })) { const r = await API.write('cuti.batal', { id: b.dataset.batal }); if (r.success) toast(r.message); }
      };
    }
  };
  async function unduhSurat(id, lampiran) { toast(lampiran ? 'Membuka lampiran…' : 'Menyiapkan surat cuti…', 'info'); const r = await API.call('cuti.surat', { id, lampiran: !!lampiran }, { timeout: 90000 }); if (r.success) unduhB64(r.data.b64, r.data.name, r.data.mime); }
  window.unduhSurat = unduhSurat;

  /* ---------- Persetujuan ---------- */
  P.persetujuan = {
    judul: 'Persetujuan Cuti',
    boleh: () => App.manajer || App.is('ATASAN'),
    render(el) {
      let data = null, fUnit = App.unitAktif(), fJenis = '';
      el.innerHTML = '<div class="split"><div><div class="page-h"><div><h1>Persetujuan Cuti</h1><div id="ps-n" style="margin-top:8px"></div></div><div class="flex wrap">' +
        (App.me.cakupan === 'ALL' ? '<select class="sel" id="ps-u" style="width:200px">' + opsi(App.units().map(u => [u.Kode_Unit, u.Nama_Unit]), fUnit, 'Semua Unit Kerja') + '</select>' : '') +
        '<select class="sel" id="ps-j" style="width:190px">' + opsi((App.ref.REF_JENIS_CUTI || []).map(j => [j.Kode, j.Nama]), '', 'Semua Jenis Cuti') + '</select></div></div><div id="ps-list">' + skel(4, 'sk-card" style="height:150px;margin-bottom:12px') + '</div></div><div id="ps-side"></div></div>';
      const tampil = () => {
        if (!data) return;
        const rows = data.tunggu.filter(c => (!fUnit || c.Kode_Unit === fUnit) && (!fJenis || c.Jenis_Cuti === fJenis));
        $('#ps-n', el).innerHTML = '<span class="pill yl chip-dot" style="height:26px;font-size:12px">' + rows.length + ' Menunggu Persetujuan</span>';
        $('#ps-list', el).innerHTML = rows.length ? '<div class="stack">' + rows.map(c => '<div class="card pad"><div class="flex" style="gap:16px;align-items:flex-start">' + av(c.NIP, c.nama, c.fotoVer, 'l') +
          '<div class="grow" style="min-width:0"><div class="flex wrap"><b style="font-size:16px">' + e(c.nama) + '</b><span class="xs muted mono">NIP. ' + e(c.NIP) + '</span></div>' +
          '<div style="margin:6px 0">' + pillCuti(c.Status) + '</div><div class="flex wrap small muted" style="gap:8px"><span>' + e(c.unitNama) + '</span>•<b style="color:var(--tx)">' + e(c.jenisNama) + '</b>•<span>Sisa cuti ' + c.sisaCuti + ' hari</span></div>' +
          '<div class="small muted" style="margin-top:6px">' + tgl(c.Tgl_Mulai, true) + ' – ' + tgl(c.Tgl_Selesai, true) + ' • ' + c.Jumlah_Hari + ' hari' + (c.atasanNama && c.Status === 'MENUNGGU_KEPEGAWAIAN' ? ' • disetujui ' + e(c.atasanNama) : '') + '</div>' +
          (c.Alasan ? '<div class="panel small" style="margin-top:10px">“' + e(c.Alasan) + '”</div>' : '') + (c.adaLampiran ? '<span class="file-chip" data-lamp="' + c.ID_Cuti + '">' + ic('file', 's') + 'Lampiran</span>' : '') + '</div>' +
          (c.bolehPutus ? '<div class="flex"><button class="btn danger" data-no="' + c.ID_Cuti + '">Tolak</button><button class="btn pri" data-ok="' + c.ID_Cuti + '">Setujui</button></div>' : '<span class="small muted">Menunggu ' + (c.Status === 'MENUNGGU_ATASAN' ? 'atasan' : 'kepegawaian') + '</span>') + '</div></div>').join('') + '</div>'
          : '<div class="card">' + kosong('Tidak ada pengajuan yang menunggu', 'Semua pengajuan sudah diputuskan.') + '</div>';
        $('#ps-side', el).innerHTML = '<h3 style="margin:0 0 12px">Ringkasan Antrean</h3><div class="stack-s" style="margin-bottom:24px"><div class="panel"><div class="xs muted">Menunggu Atasan</div><div class="bb" style="font-size:22px">' + data.ringkas.atasan + ' Pengajuan</div></div><div class="panel"><div class="xs muted">Menunggu Kepegawaian</div><div class="bb" style="font-size:22px;color:var(--teal)">' + data.ringkas.kepegawaian + ' Pengajuan</div></div></div>' +
          '<h3 style="margin:0 0 12px">Riwayat Keputusan Terakhir</h3><div class="stack-s">' + (data.riwayat.length ? data.riwayat.map(c => '<div class="panel"><b class="small">' + e(c.nama) + '</b><div class="xs muted">' + e(c.jenisNama) + ' • ' + tgl(c.Tgl_Mulai, true) + '</div><div style="margin-top:6px">' + pillCuti(c.Status) + '</div></div>').join('') : '<span class="small muted">Belum ada.</span>') + '</div>';
        Foto.hydrate(el);
      };
      API.watch('pg:ps', 'cuti.antrean', {}, d => { data = d; tampil(); }, { maxAge: 10000 });
      const u = $('#ps-u', el); if (u) u.onchange = () => { fUnit = u.value; tampil(); };
      $('#ps-j', el).onchange = ev => { fJenis = ev.target.value; tampil(); };
      el.onclick = async ev => {
        const l = ev.target.closest('[data-lamp]'); if (l) return unduhSurat(l.dataset.lamp, true);
        const ok = ev.target.closest('[data-ok]'), no = ev.target.closest('[data-no]'); if (!ok && !no) return;
        const c = data.tunggu.find(x => x.ID_Cuti === (ok || no).dataset.ok || x.ID_Cuti === (ok || no).dataset.no);
        const cat = await konfirmasi(ok ? 'Konfirmasi Persetujuan' : 'Tolak Pengajuan', e(c.nama) + ' — ' + e(c.jenisNama) + ' (' + tgl(c.Tgl_Mulai, true) + ' – ' + tgl(c.Tgl_Selesai, true) + ' • ' + c.Jumlah_Hari + ' hari)',
          { input: ok ? 'Catatan Persetujuan' : 'Alasan Penolakan', wajib: !ok, placeholder: ok ? 'Tuliskan catatan persetujuan (opsional)…' : 'Wajib diisi…', ok: ok ? 'Konfirmasi Setujui' : 'Tolak Pengajuan', bahaya: !ok });
        if (!cat) return;
        const idx = data.tunggu.indexOf(c); data.tunggu.splice(idx, 1); tampil();                     // optimistis
        const r = await API.write('cuti.putus', { id: c.ID_Cuti, setuju: !!ok, catatan: typeof cat === 'string' ? cat : '' });
        if (r.success) { toast(r.message); App.tugas = Math.max(0, App.tugas - 1); App.badge(); } else { data.tunggu.splice(idx, 0, c); tampil(); }
      };
    }
  };

  /* ---------- Kalender Cuti ---------- */
  P.kalender = {
    judul: 'Kalender Cuti',
    render(el) {
      let bulan = today().slice(0, 7), unit = App.unitAktif(), data = null;
      const WARNA = { kuning: '', teal: 'teal', hijau: 'teal', abu: 'gray', ungu: 'ungu', biru: 'biru' };
      el.innerHTML = '<div class="toolbar"><div class="flex"><button class="ib" id="kl-p" aria-label="Bulan sebelumnya">' + ic('left') + '</button><b id="kl-b" style="font-size:20px;min-width:180px;text-align:center"></b><button class="ib" id="kl-n" aria-label="Bulan berikutnya">' + ic('right') + '</button></div>' +
        '<button class="btn sm" id="kl-t">Hari Ini</button><span class="grow"></span>' + (App.me.cakupan === 'ALL' ? '<select class="sel" id="kl-u" style="width:220px">' + opsi(App.units().map(u => [u.Kode_Unit, u.Nama_Unit]), unit, 'Semua Unit Kerja') + '</select>' : '') +
        (App.pegawaiTerhubung ? '<button class="btn pri" onclick="CutiForm.buka()">' + ic('plus') + 'Ajukan Cuti</button>' : '') + '</div><div id="kl-isi">' + skel(1, 'sk-card" style="height:560px') + '</div>' +
        '<div class="flex wrap small muted" style="margin-top:14px;gap:16px">' + (App.ref.REF_JENIS_CUTI || []).map(j => '<span class="flex"><i style="width:10px;height:10px;border-radius:50%;background:' + ({ kuning: '#FACC15', teal: '#134E4A', hijau: '#99F6E4', abu: '#9AA3AF', ungu: '#7C3AED', biru: '#3B82F6' }[j.Warna] || '#FACC15') + '"></i>' + e(j.Nama) + '</span>').join('') + '<span class="flex"><i style="width:10px;height:10px;border-radius:50%;background:#FECACA"></i>Libur Nasional</span><span class="flex"><i style="width:10px;height:10px;border:1px dashed var(--tx2);border-radius:50%"></i>Menunggu persetujuan</span></div>';
      const gambar = () => {
        const [y, m] = bulan.split('-').map(Number); $('#kl-b', el).textContent = BLN[m - 1] + ' ' + y;
        if (!data) return;
        const awal = new Date(Date.UTC(y, m - 1, 1)), dow = (awal.getUTCDay() + 6) % 7, mulai = addDays(bulan + '-01', -dow), t0 = today();
        const lib = {}; data.libur.forEach(l => lib[l.tanggal] = l);
        let html = '<div class="cal"><div class="hd7">' + ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'].map(h => '<div>' + h + '</div>').join('') + '</div><div class="wk">';
        for (let i = 0; i < 42; i++) {
          const d = addDays(mulai, i), out = d.slice(0, 7) !== bulan, ev = data.cuti.filter(c => c.mulai <= d && c.selesai >= d), l = lib[d];
          if (i === 35 && out) break;
          html += '<div class="d ' + (out ? 'out ' : '') + (l ? 'libur ' : '') + (d === t0 ? 'today ' : '') + (i % 7 === 6 ? 'min' : '') + '"><span class="n">' + Number(d.slice(8)) + '</span>' + (l ? '<span class="lib" title="' + e(l.ket) + '">' + e(l.ket) + '</span>' : '') +
            ev.slice(0, 3).map(c => { const j = App.jenisCuti(c.jenis); return '<span class="ev ' + (WARNA[j.Warna] || '') + (/^MENUNGGU/.test(c.status) ? ' pending' : '') + '" title="' + e(c.namaLengkap + ' — ' + j.Nama) + '" data-nip="' + c.nip + '"><span class="ini">' + e(inisial(c.nama)) + '</span>' + e(c.nama.split(' ').slice(0, 2).join(' ')) + ' (' + e(j.Nama.replace('Cuti ', '')) + ')</span>'; }).join('') +
            (ev.length > 3 ? '<span class="more">+' + (ev.length - 3) + ' lainnya</span>' : '') + '</div>';
        }
        $('#kl-isi', el).innerHTML = html + '</div></div>';
      };
      const muat = () => { gambar(); API.stopWatch('pg:kal'); API.watch('pg:kal', 'cuti.kalender', { bulan, unit }, d => { data = d; gambar(); }); };
      const geser = n => { const [y, m] = bulan.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + n, 1)); bulan = d.toISOString().slice(0, 7); data = null; $('#kl-isi', el).innerHTML = skel(1, 'sk-card" style="height:560px'); muat(); };
      $('#kl-p', el).onclick = () => geser(-1); $('#kl-n', el).onclick = () => geser(1); $('#kl-t', el).onclick = () => { bulan = today().slice(0, 7); muat(); };
      const u = $('#kl-u', el); if (u) u.onchange = () => { unit = u.value; muat(); };
      el.onclick = ev => { const x = ev.target.closest('.ev[data-nip]'); if (x && (App.manajer || App.is('ATASAN'))) location.hash = '#/profil/' + x.dataset.nip; };
      muat();
    }
  };
})();

/* ---------- Formulir pengajuan cuti (panel kanan) ---------- */
const CutiForm = {
  hitung(jenis, mulai, selesai) {
    if (!mulai || !selesai || selesai < mulai) return 0;
    if (jenis && jenis.Satuan === 'KALENDER') return Math.round((new Date(selesai) - new Date(mulai)) / 864e5) + 1;
    const lib = new Set((App.ref.REF_HARI_LIBUR || []).map(l => String(l.Tanggal).slice(0, 10)));
    let n = 0, t = mulai; while (t <= selesai) { const d = new Date(t + 'T00:00:00Z').getUTCDay(); if (d && d !== 6 && !lib.has(t)) n++; t = addDays(t, 1); } return n;
  },
  async buka() {
    const c = API.ambilCache('cuti.saya', {}), info = c ? c.d : await API.get('cuti.saya', {}).catch(() => null);
    const status = (info && info.status) || App.me.status || 'PNS', s = (info && info.saldo) || {};
    const jenis = (App.ref.REF_JENIS_CUTI || []).filter(j => j.Aktif !== 'TIDAK' && String(j.Berlaku_Untuk).split(',').includes(status));
    const m = drawer('Ajukan Cuti', 'Lengkapi formulir permohonan cuti pegawai', '<form id="cf" class="stack">' +
      fld('Jenis Cuti', '<select class="sel" name="jenis" id="cf-j">' + jenis.map(j => '<option value="' + e(j.Kode) + '">' + e(j.Nama) + (j.Pakai_Saldo === 'YA' ? ' (Sisa ' + (s.tersedia != null ? s.tersedia : s.sisa || 0) + ' Hari)' : '') + '</option>').join('') + '</select>', { req: true }) +
      '<div class="form-grid">' + fld('Tanggal Mulai', '<input class="inp" type="date" name="mulai" id="cf-m" min="' + addDays(today(), -30) + '">', { req: true }) + fld('Tanggal Selesai', '<input class="inp" type="date" name="selesai" id="cf-s">', { req: true }) + '</div>' +
      '<div id="cf-h"></div>' + fld('Alasan Cuti', '<textarea class="ta" name="alasan" placeholder="Tuliskan alasan pengajuan cuti Anda…"></textarea>') +
      fld('Alamat Selama Cuti', '<input class="inp" name="alamat" value="' + e((info && info.alamat) || '') + '" placeholder="Jl. …">') + fld('No. HP Selama Cuti', '<input class="inp" name="hp" inputmode="tel" value="' + e((info && info.hp) || '') + '">') +
      '<div class="fld"><label id="cf-ll">Lampiran Pendukung (Opsional)</label>' + dropzone('cf-drop', 'Klik untuk unggah berkas') + '</div>' + '</form>',
      '<button class="btn" data-close>Batal</button><button class="btn pri" id="cf-ok">Ajukan</button>');
    const f = $('#cf', m.el), dz = pasangDrop(m.el, 'cf-drop');
    const upd = () => {
      const j = jenis.find(x => x.Kode === $('#cf-j', f).value), mm = $('#cf-m', f).value, ss = $('#cf-s', f).value;
      if (mm && (!ss || ss < mm)) $('#cf-s', f).value = mm;
      $('#cf-s', f).min = mm || '';
      $('#cf-ll', f).innerHTML = 'Lampiran Pendukung ' + (j && j.Wajib_Lampiran === 'YA' ? '<span class="req">* wajib</span>' : '(Opsional)');
      const n = this.hitung(j, mm, $('#cf-s', f).value);
      $('#cf-h', f).innerHTML = mm ? '<span class="pill teal" style="height:28px;font-size:12.5px">' + ic('info', 's') + 'Jumlah hari' + (j && j.Satuan === 'KALENDER' ? '' : ' kerja') + ': <b>' + n + ' hari</b></span>' + (j && j.Pakai_Saldo === 'YA' && n > (s.tersedia != null ? s.tersedia : s.sisa) ? ' <span class="pill bad">Melebihi sisa cuti</span>' : '') : '';
    };
    f.onchange = upd; f.oninput = upd; upd();
    $('#cf-ok', m.el).onclick = async () => {
      const d = formData(f); let lampiran;
      if (!d.mulai || !d.selesai) return toast('Isi tanggal mulai dan selesai.', 'err');
      try { lampiran = await dz.ambil(); } catch (er) { return toast(er.message, 'err'); }
      const b = $('#cf-ok', m.el); sibuk(b, true, 'Mengirim…');
      const r = await API.write('cuti.ajukan', Object.assign(d, { lampiran }));
      sibuk(b, false);
      if (r.success) { toast(r.message); Layer.close(m); }
    };
  }
};
window.CutiForm = CutiForm;
