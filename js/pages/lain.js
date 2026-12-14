/* Notifikasi, Laporan, Log Audit, Verifikasi surat (publik), Bantuan. */
'use strict';
(function () {
  const P = window.Pages || (window.Pages = {});

  /* ---------- Notifikasi ---------- */
  P.notifikasi = {
    judul: 'Notifikasi',
    render(el) {
      el.innerHTML = '<div class="page-h"><div><h1>Notifikasi</h1><p>Pemberitahuan cuti, dokumen, usulan, dan tenggat untuk Anda.</p></div><button class="btn" id="nt-all">' + ic('check') + 'Tandai semua dibaca</button></div><div id="nt-isi">' + skel(6) + '</div>';
      let rows = [];
      const grup = s => { const d = String(s).slice(0, 10), t = today(); return d === t ? 'Hari ini' : d === addDays(t, -1) ? 'Kemarin' : d >= addDays(t, -7) ? 'Minggu ini' : 'Sebelumnya'; };
      const tampil = () => {
        const box = $('#nt-isi', el); if (!rows.length) { box.innerHTML = '<div class="card">' + kosong('Belum ada notifikasi') + '</div>'; return; }
        const g = {}; rows.forEach(r => (g[grup(r.Dibuat_Pada)] = g[grup(r.Dibuat_Pada)] || []).push(r));
        box.innerHTML = Object.keys(g).map(k => '<h3 class="small muted" style="margin:18px 0 8px;text-transform:uppercase;letter-spacing:.06em">' + k + '</h3><div class="card">' + g[k].map(r =>
          '<a class="flex" href="' + e(r.Tautan || '#/notifikasi') + '" data-id="' + e(r.ID) + '" style="padding:14px 16px;border-bottom:1px solid var(--line);align-items:flex-start;' + (r.Sudah_Dibaca !== 'YA' ? 'background:#FFFDF2' : '') + '">' +
          '<span class="ic ' + (/ditolak|lewat/i.test(r.Judul) ? 'red' : /setuju|disetujui|verifikasi/i.test(r.Judul) ? 'teal' : 'yl') + '" style="width:36px;height:36px;border-radius:50%;display:grid;place-items:center;flex-shrink:0">' + ic(/cuti/i.test(r.Judul) ? 'calcheck' : /dokumen/i.test(r.Judul) ? 'file' : /tenggat/i.test(r.Judul) ? 'alarm' : 'bell', 's') + '</span>' +
          '<div class="grow"><b>' + e(r.Judul) + '</b><div class="small muted">' + e(r.Pesan) + '</div><div class="xs muted2" style="margin-top:4px">' + relatif(r.Dibuat_Pada) + '</div></div>' + (r.Sudah_Dibaca !== 'YA' ? '<span style="width:9px;height:9px;border-radius:50%;background:var(--yl);margin-top:6px"></span>' : '') + '</a>').join('') + '</div>').join('');
      };
      API.watch('pg:nt', 'notif.list', {}, d => { rows = d; tampil(); }, { maxAge: 5000 });
      $('#nt-all', el).onclick = async () => { rows.forEach(r => r.Sudah_Dibaca = 'YA'); tampil(); App.notif = 0; App.badge(); await API.write('notif.read', { semua: true }, { silent: true }); };
      el.onclick = ev => { const a = ev.target.closest('a[data-id]'); if (a) { const r = rows.find(x => x.ID === a.dataset.id); if (r && r.Sudah_Dibaca !== 'YA') { App.notif = Math.max(0, App.notif - 1); App.badge(); API.write('notif.read', { ids: [r.ID] }, { silent: true }); } } };
    }
  };

  /* ---------- Laporan ---------- */
  P.laporan = {
    judul: 'Laporan',
    boleh: () => App.manajer,
    render(el) {
      const y = new Date().getFullYear(), unit = App.unitAktif();
      const kartu = (id, icn, judul, desk, kontrol) => '<div class="card pad"><div class="flex" style="align-items:flex-start;gap:14px"><span class="ic yl" style="width:44px;height:44px;border-radius:12px;display:grid;place-items:center;flex-shrink:0">' + ic(icn) + '</span><div class="grow"><h3 style="margin:0 0 4px;font-size:16px">' + judul + '</h3><p class="small muted" style="margin:0 0 12px">' + desk + '</p>' + (kontrol || '') + '<div class="flex wrap"><button class="btn sm" data-x="' + id + '">' + ic('dl', 's') + 'Excel</button><button class="btn sm" data-p="' + id + '">' + ic('print', 's') + 'Cetak / PDF</button></div></div></div></div>';
      el.innerHTML = '<div class="page-h"><div><h1>Laporan</h1><p>Unduh laporan ke Excel atau cetak/simpan sebagai PDF. Cakupan: <b>' + e(App.unitLabel()) + '</b>.</p></div></div><div class="grid g2">' +
        kartu('peg', 'users', 'Daftar Pegawai', 'Seluruh pegawai aktif beserta pangkat, jabatan, unit, pendidikan, dan TMT pensiun.') +
        kartu('duk', 'list', 'Daftar Urut Kepangkatan (DUK)', 'DUK PNS terurut otomatis sesuai kriteria kepangkatan.') +
        kartu('cuti', 'calcheck', 'Rekap Cuti', 'Pengajuan cuti per periode, per jenis, dan per unit.', '<div class="flex wrap" style="margin-bottom:10px"><select class="sel sm" id="lp-y" style="width:110px">' + opsi([y + 1, y, y - 1, y - 2], y) + '</select><select class="sel sm" id="lp-m" style="width:150px">' + opsi(BLN.map((b, i) => [i + 1, b]), '', 'Setahun penuh') + '</select></div>') +
        kartu('saldo', 'sliders', 'Saldo Cuti Tahunan', 'Hak, sisa N-1/N-2, terpakai, dan sisa cuti tahunan seluruh pegawai.') +
        kartu('rem', 'alarm', 'Tenggat Kepegawaian', 'Daftar KGB, kenaikan pangkat, pensiun, dan dokumen berakhir beserta status tindak lanjut.') +
        kartu('pensiun', 'walk', 'Proyeksi Pensiun', 'Pegawai yang mencapai BUP dalam 5 tahun ke depan.') + '</div>';
      const ambil = async jenis => {
        toast('Menyiapkan laporan…', 'info');
        if (jenis === 'peg') { const d = await API.get('peg.list', {}); const rows = d.r.map(r => { const o = {}; d.h.forEach((k, i) => o[k] = r[i]); return o; }).filter(p => p.Status_Aktif === 'Aktif' && (!unit || p.Kode_Unit === unit)); return { judul: 'Daftar Pegawai', rows: rows.map((p, i) => ({ No: i + 1, NIP: p.NIP, Nama: namaL(p), Status: p.Status_Kepegawaian, 'Pangkat/Gol': p.Pangkat_Gol, 'TMT Pangkat': p.TMT_Pangkat, Jabatan: p.Jabatan, 'Jenis Jabatan': p.Jenis_Jabatan, Unit: App.unitNama(p.Kode_Unit), Pendidikan: p.Pendidikan_Terakhir, 'Tgl Lahir': p.Tgl_Lahir, 'TMT Pensiun': p.TMT_Pensiun })) }; }
        if (jenis === 'duk') { const d = await API.get('duk.list', { unit }); return { judul: 'DUK ' + d.unitNama, rows: d.rows.map(r => ({ No: r.no, NIP: r.nip, Nama: r.nama, 'Pangkat/Gol': r.pangkat, 'TMT Pangkat': r.tmtPangkat, Jabatan: r.jabatan, 'Masa Kerja': r.masaKerja, Diklat: r.diklat, Pendidikan: r.pendidikan, Usia: r.usia, Unit: r.unit })) }; }
        if (jenis === 'cuti') { const th = $('#lp-y', el).value, bl = $('#lp-m', el).value, d = await API.get('cuti.rekap', { tahun: th, bulan: bl, unit }); return { judul: 'Rekap Cuti ' + (bl ? BLN[bl - 1] + ' ' : '') + th, rows: d.rows.map((c, i) => ({ No: i + 1, NIP: c.NIP, Nama: c.nama, Unit: c.unitNama, Jenis: c.jenisNama, Mulai: c.Tgl_Mulai, Selesai: c.Tgl_Selesai, Hari: Number(c.Jumlah_Hari), Status: (STATUS_CUTI[c.Status] || [0, c.Status])[1], 'No Surat': c.No_Surat })) }; }
        if (jenis === 'saldo') { const d = await API.get('saldo.list', { unit }); return { judul: 'Saldo Cuti Tahunan ' + d.tahun, rows: d.rows.map((s, i) => ({ No: i + 1, NIP: s.nip, Nama: s.nama, Unit: App.unitNama(s.unit), Hak: s.hak, 'Sisa N-1': s.n1, 'Sisa N-2': s.n2, Penyesuaian: s.penyesuaian, Terpakai: s.terpakai, Sisa: s.sisa })) }; }
        if (jenis === 'rem') { const d = await API.get('rem.list', { unit, semua: true }); return { judul: 'Tenggat Kepegawaian', rows: d.rows.map((r, i) => ({ No: i + 1, Jenis: r.Jenis, NIP: r.NIP, Nama: r.nama, Unit: r.unitNama, 'Jatuh Tempo': r.Tgl_Jatuh_Tempo, Tahap: r.Tahap, Status: r.Status, Catatan: r.Catatan })) }; }
        if (jenis === 'pensiun') { const d = await API.get('peg.list', {}), b = (y + 5) + '-12-31', t = today(); const rows = d.r.map(r => { const o = {}; d.h.forEach((k, i) => o[k] = r[i]); return o; }).filter(p => p.Status_Aktif === 'Aktif' && p.TMT_Pensiun && p.TMT_Pensiun >= t && p.TMT_Pensiun <= b && (!unit || p.Kode_Unit === unit)).sort((a, c) => a.TMT_Pensiun.localeCompare(c.TMT_Pensiun)); return { judul: 'Proyeksi Pensiun ' + y + '–' + (y + 5), rows: rows.map((p, i) => ({ No: i + 1, 'TMT Pensiun': p.TMT_Pensiun, NIP: p.NIP, Nama: namaL(p), Jabatan: p.Jabatan, Unit: App.unitNama(p.Kode_Unit), 'Pangkat/Gol': p.Pangkat_Gol })) }; }
      };
      el.onclick = async ev => {
        const x = ev.target.closest('[data-x]'), p = ev.target.closest('[data-p]'); if (!x && !p) return;
        try {
          const r = await ambil((x || p).dataset.x || (x || p).dataset.p);
          if (!r.rows.length) return toast('Tidak ada data untuk laporan ini.', 'warn');
          if (x) return eksporExcel(r.judul + ' ' + today(), { Laporan: r.rows });
          const k = Object.keys(r.rows[0]);
          cetak(r.judul, '<h1>' + e(r.judul) + '</h1><h2>' + e(App.unitLabel()) + ' · dicetak ' + tgl(today()) + '</h2><table><thead><tr>' + k.map(h => '<th>' + e(h) + '</th>').join('') + '</tr></thead><tbody>' + r.rows.map(o => '<tr>' + k.map(h => '<td>' + e(/^(Mulai|Selesai|TMT|Tgl|Jatuh)/.test(h) ? tgl(o[h], true) : o[h]) + '</td>').join('') + '</tr>').join('') + '</tbody></table>');
        } catch (er) { toast(er.message, 'err'); }
      };
    }
  };

  /* ---------- Log Audit ---------- */
  P.audit = {
    judul: 'Log Audit',
    boleh: () => App.is('ADMIN'),
    render(el) {
      const f = { cari: '', aksi: '', dari: '', sampai: '', halaman: 1 };
      el.innerHTML = '<div class="page-h"><div><h1>Log Audit</h1><p>Jejak setiap perubahan data, persetujuan, dan login. Data rahasia (sandi, token) tidak pernah dicatat.</p></div></div>' +
        '<div class="card pad-s" style="margin-bottom:16px"><div class="flex wrap"><div class="search grow" style="min-width:200px"><input class="inp" id="au-q" placeholder="Cari NIP, aksi, keterangan…">' + ic('search', 's') + '</div>' +
        '<select class="sel" id="au-a" style="width:180px">' + opsi([['peg.', 'Data pegawai'], ['cuti.', 'Cuti'], ['dok.', 'Dokumen'], ['user.', 'Akun'], ['ref.', 'Referensi'], ['impor.', 'Impor'], ['LOGIN', 'Login'], ['wa.', 'WhatsApp'], ['crm.', 'CRM'], ['usulan.', 'Usulan']], '', 'Semua aksi') + '</select>' +
        '<input class="inp" type="date" id="au-d" style="width:160px" title="Dari"><input class="inp" type="date" id="au-s" style="width:160px" title="Sampai"></div></div><div id="au-isi">' + skel(8) + '</div>';
      const warna = a => /^LOGIN_(GAGAL|DIKUNCI|DARURAT_GAGAL)/.test(a) ? 'bad' : /LOGIN/.test(a) ? 'gray' : /del|batal|status/i.test(a) ? 'bad' : /save|buat|upload|ajukan|impor/i.test(a) ? 'ok' : 'info';
      const muat = () => {
        API.stopWatch('pg:au');
        API.watch('pg:au', 'audit.list', Object.assign({}, f), d => {
          $('#au-isi', el).innerHTML = d.rows.length ? '<div class="tblw"><table class="tbl cardify"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Data</th><th>Keterangan</th></tr></thead><tbody>' + d.rows.map(r =>
            '<tr><td class="nowrap small" data-l="Waktu">' + tglJam(r.Waktu) + '</td><td><b class="small">' + e(r.pelakuNama) + '</b><div class="xs muted">' + e(r.Peran) + '</div></td><td><span class="pill ' + warna(r.Aksi) + '">' + e(r.Aksi) + '</span></td><td class="small" data-l="Data">' + e(r.Sheet) + (r.ID_Data ? ' · <span class="mono">' + e(r.ID_Data) + '</span>' : '') + '<div class="xs muted" style="max-width:340px;overflow-wrap:anywhere">' + e(r.Data_Sesudah) + '</div></td><td class="small" data-l="Ket">' + e(r.Keterangan || '') + '</td></tr>').join('') + '</tbody></table></div>' + (d.total > d.per ? pager(d.total, d.halaman, d.per, [50]) : '')
            : '<div class="card">' + kosong('Tidak ada catatan') + '</div>';
        });
      };
      $('#au-q', el).oninput = debounce(ev => { f.cari = ev.target.value; f.halaman = 1; muat(); }, 400);
      $('#au-a', el).onchange = ev => { f.aksi = ev.target.value; f.halaman = 1; muat(); };
      $('#au-d', el).onchange = ev => { f.dari = ev.target.value; muat(); }; $('#au-s', el).onchange = ev => { f.sampai = ev.target.value; muat(); };
      el.onclick = ev => { const b = ev.target.closest('[data-pg]'); if (b && !b.disabled) { f.halaman = Number(b.dataset.pg); muat(); } };
      muat();
    }
  };

  /* ---------- Verifikasi surat cuti (publik, dari QR) ---------- */
  P.verifikasi = {
    async render(root, params) {
      root.innerHTML = '<div class="auth verif"><div class="box center" id="vf">' + skel(4) + '</div></div>';
      const box = $('#vf');
      if (!API.siap()) { box.innerHTML = kosong('Konfigurasi belum lengkap'); return; }
      let r; try { r = await API.raw({ action: 'public.verifikasi', data: { kode: params[0] || '' } }); } catch (er) { box.innerHTML = kosong('Tidak dapat memeriksa', er.message); return; }
      const d = r.data || {};
      if (!r.success || !d.valid) {
        box.innerHTML = '<div class="ok-badge" style="background:var(--bad-bg);color:var(--bad)">' + ic('xc', 'l') + '</div><h1 style="font-size:22px">' + (d.dibatalkan ? 'Surat Telah Dibatalkan' : 'Dokumen Tidak Valid') + '</h1><p class="sub">' + (d.dibatalkan ? 'Cuti pada surat ini telah dibatalkan oleh kepegawaian.' : 'Kode verifikasi tidak dikenal. Dokumen ini tidak diterbitkan oleh SIMPEG Sulsel.') + '</p>' + (d.noSurat ? '<div class="panel small">No. ' + e(d.noSurat) + '</div>' : '');
        return;
      }
      box.innerHTML = '<div class="ok-badge" style="background:var(--ok-bg);color:var(--ok)">' + ic('okc', 'l') + '</div><span class="pill ok" style="height:26px;font-size:12px">Dokumen Asli</span><h1 style="font-size:22px;margin-top:12px">Surat Izin Cuti</h1><p class="sub">' + e(d.instansi) + '</p>' +
        '<div style="text-align:left" class="stack-s">' + [['Nomor Surat', d.noSurat], ['Nama Pegawai', d.nama], ['NIP', d.nipSamar], ['Jenis Cuti', d.jenis], ['Tanggal', tgl(d.mulai) + ' – ' + tgl(d.selesai) + ' (' + d.hari + ' hari)'], ['Unit Kerja', d.unit], ['Tanggal Terbit', tgl(d.tanggalSurat)]]
          .map(x => '<div class="flex between" style="border-bottom:1px dashed var(--line);padding:8px 0"><span class="muted small">' + x[0] + '</span><b class="small" style="text-align:right">' + e(x[1]) + '</b></div>').join('') + '</div>' +
        '<p class="xs muted" style="margin-top:16px">Diverifikasi ' + tgl(today()) + ' melalui SIMPEG Sulsel.</p>';
    }
  };

  /* ---------- Bantuan ---------- */
  P.bantuan = {
    judul: 'Bantuan',
    render(el) {
      const q = (t, isi) => '<details class="card pad-s" style="margin-bottom:10px"><summary class="b" style="cursor:pointer">' + e(t) + '</summary><div class="small muted" style="margin-top:8px">' + isi + '</div></details>';
      el.innerHTML = '<div class="page-h"><div><h1>Panduan Penggunaan</h1><p>Jawaban singkat untuk pertanyaan yang sering muncul.</p></div></div>' +
        q('Bagaimana mengajukan cuti?', 'Menu <b>Cuti & Izin</b> → <b>Ajukan Cuti</b>. Pilih jenis, tanggal, isi alasan, lalu Ajukan. Pengajuan ke atasan langsung, lalu ke kepegawaian. Surat cuti ber-QR dapat diunduh setelah disetujui.') +
        q('Mengapa sisa cuti saya berkurang padahal belum disetujui?', 'Hari cuti yang sedang menunggu persetujuan ditahan sementara agar tidak melebihi saldo. Bila ditolak/dibatalkan, hari tersebut kembali.') +
        q('Data saya salah, bagaimana memperbaikinya?', 'Buka <b>Profil Saya</b> → <b>Usulkan Perubahan</b>. Admin kepegawaian unit akan memeriksa dan menyetujui.') +
        q('Bagaimana mengganti foto profil?', 'Buka Profil Saya, klik foto, pilih gambar. Foto otomatis diperkecil.') +
        q('Lupa kata sandi?', 'Hubungi admin kepegawaian unit Anda untuk membuat sandi sementara baru.') +
        q('Memasang aplikasi di HP', 'Android (Chrome): menu ⋮ → Instal aplikasi. iPhone (Safari): Bagikan → Tambahkan ke Layar Utama.') +
        q('Bagi admin: data tidak langsung berubah setelah saya edit di Google Sheets', 'Aplikasi memakai cache agar cepat. Setelah mengedit langsung di spreadsheet, Super Admin membuka <b>Pengaturan → Pemantauan Kuota</b> lalu menekan <b>Segarkan Cache Server</b>.');
    }
  };
})();
