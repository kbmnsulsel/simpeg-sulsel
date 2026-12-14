/* Dashboard: versi admin/pimpinan (statistik & grafik) dan versi pegawai. */
'use strict';
(function () {
  const P = window.Pages || (window.Pages = {});
  P.dashboard = {
    judul: 'Dashboard',
    render(el) {
      if (!App.manajer) return dashPegawai(el);
      const unit = App.unitAktif();
      el.innerHTML = '<div class="page-h"><div><h1>Dashboard</h1><p>Ringkasan data kepegawaian dan status operasional SDM terkini.</p></div>' +
        '<div class="flex wrap">' + (App.me.cakupan === 'ALL' ? '<select class="sel" id="d-unit" style="width:260px">' + opsi(App.units().map(u => [u.Kode_Unit, u.Nama_Unit]), unit, 'Semua Unit (Kanwil & Kantah)') + '</select>' : '') +
        '<button class="btn" id="d-eks">' + ic('dl') + 'Ekspor</button></div></div><div id="d-isi">' + skelDash() + '</div>';
      const u = $('#d-unit', el); if (u) u.onchange = () => { App.unit = u.value; localStorage.setItem('simpeg.unit', u.value); App.shell(); App.go(true); };
      let data = null;
      $('#d-eks', el).onclick = () => data && eksporDash(data);
      API.watch('pg:dash', 'dash.stats', { unit }, d => { data = d; gambar($('#d-isi', el), d); }, { maxAge: 30000 });
    }
  };
  function skelDash() { return '<div class="grid g5" style="margin-bottom:16px">' + skel(5, 'sk-card" style="height:150px') + '</div><div class="grid g2">' + skel(2, 'sk-card') + '</div>'; }
  function stat(label, v, s, icn, cls, link) {
    return '<a class="card stat" href="' + (link || '#') + '"><div class="top"><span>' + label + '</span><span class="ic ' + cls + '">' + ic(icn, 's') + '</span></div><div class="v mono">' + v + '</div><div class="s">' + s + '</div></a>';
  }
  function gambar(box, d) {
    if (!box) return;
    const st = d.status || {}, gol = d.gol || {}, maxG = Math.max(1, ...Object.values(gol));
    const jj = d.jenisJabatan || {}, totJ = Object.values(jj).reduce((a, b) => a + b, 0) || 1;
    const warnaJ = { Fungsional: '#FACC15', Struktural: '#1F2228', Pelaksana: '#C4C9D2' };
    let acc = 0; const seg = Object.keys(jj).map(k => { const a = acc; acc += jj[k] / totJ * 360; return (warnaJ[k] || '#9AA3AF') + ' ' + a + 'deg ' + acc + 'deg'; }).join(',');
    const usia = d.usia || {}, maxU = Math.max(1, ...Object.values(usia).map(x => x.PNS + x.PPPK));
    const units = (d.perUnit || []).slice(0, 6), maxUn = Math.max(1, ...units.map(x => x.jumlah));
    const rinci = d.tenggatRinci || {};
    box.innerHTML =
      '<div class="grid g5" style="margin-bottom:16px">' +
      stat('Pegawai Aktif', num(d.total), (d.baruBulanIni ? '↗ +' + d.baruBulanIni + ' bulan ini' : d.unitNama), 'users', 'yl', '#/pegawai') +
      stat('PNS / PPPK / CPNS', num(st.PNS || 0) + ' / ' + num(st.PPPK || 0) + ' / ' + num(st.CPNS || 0), 'Komposisi status kepegawaian', 'idcard', 'teal', '#/pegawai') +
      stat('Cuti Menunggu Persetujuan', num(d.cutiMenunggu), d.cutiMenunggu ? '<span style="color:#A16207">Perlu ditinjau</span>' : 'Tidak ada antrean', 'calcheck', 'yl', '#/persetujuan') +
      stat('Tenggat Bulan Ini', num(d.tenggatBulanIni), '<span style="color:var(--bad)">KGB ' + (rinci.KGB || 0) + ' · KP ' + (rinci.KP || 0) + ' · Dok ' + (rinci.DOKUMEN || 0) + '</span>', 'alarm', 'red', '#/pengingat') +
      stat('Pensiun 12 Bulan ke Depan', num(d.pensiun12), 'Persiapan BUP & SK pensiun', 'walk', 'gray', '#/pengingat?jenis=PENSIUN') + '</div>' +
      '<div class="grid g2" style="margin-bottom:16px">' +
      '<div class="card pad"><div class="card-h"><div><h3>Pegawai per Golongan</h3><p>Distribusi golongan ruang PNS & PPPK</p></div><span class="tag-gray">Total: ' + num(d.total) + '</span></div>' +
      '<div class="bars">' + Object.keys(gol).map(k => '<div class="b"><span>' + num(gol[k]) + '</span><i style="height:' + Math.max(3, Math.round(gol[k] / maxG * 150)) + 'px"></i></div>').join('') + '</div>' +
      '<div class="bars-x">' + Object.keys(gol).map(k => '<span>' + e(k) + '</span>').join('') + '</div></div>' +
      '<div class="card pad"><div class="card-h"><div><h3>Jenis Jabatan</h3><p>Proporsi jabatan struktural, fungsional & pelaksana</p></div></div>' +
      '<div class="flex" style="gap:28px;flex-wrap:wrap"><div class="donut" style="background:conic-gradient(' + (seg || '#EEF1F4 0deg 360deg') + ')"><div><b>' + num(d.total) + '</b><small>Pegawai</small></div></div>' +
      '<div class="legend">' + Object.keys(jj).map(k => '<div><i style="background:' + (warnaJ[k] || '#9AA3AF') + '"></i>' + e(k) + '<b>' + Math.round(jj[k] / totJ * 100) + '% (' + num(jj[k]) + ')</b></div>').join('') + '</div></div></div></div>' +
      '<div class="grid g2" style="margin-bottom:16px">' +
      '<div class="card pad"><div class="card-h"><div><h3>Pegawai per Unit Kerja</h3><p>' + units.length + ' satuan kerja dengan jumlah SDM terbanyak</p></div></div><div class="stack-s">' +
      (units.length ? units.map(u => '<div class="hbar"><div class="r"><span>' + e(u.nama) + '</span><b>' + num(u.jumlah) + '</b></div><div class="t"><i style="width:' + (u.jumlah / maxUn * 100) + '%"></i></div></div>').join('') : kosong('Belum ada data')) + '</div></div>' +
      '<div class="card pad"><div class="card-h"><div><h3>Kelompok Usia</h3><p>Perbandingan PNS & PPPK berdasarkan rentang usia</p></div><div class="flex small"><i style="width:10px;height:10px;background:var(--yl);border-radius:3px"></i>PNS <i style="width:10px;height:10px;background:var(--ink);border-radius:3px;margin-left:6px"></i>PPPK</div></div><div class="stack-s">' +
      Object.keys(usia).map(k => { const x = usia[k], t = x.PNS + x.PPPK; return '<div class="hbar"><div class="r"><span>' + e(k.replace('<30', '< 30').replace('50+', '50+') + ' Tahun') + '</span><span class="muted">' + num(t) + '</span></div><div class="t"><i style="width:' + (x.PNS / maxU * 100) + '%"></i><i class="d" style="width:' + (x.PPPK / maxU * 100) + '%"></i></div></div>'; }).join('') + '</div></div></div>' +
      '<div class="grid g3">' +
      listCard('Pensiun 12 Bulan ke Depan', '#/pengingat?jenis=PENSIUN', d.pensiunList, x => x.unit, x => '<span class="date-chip">' + tgl(x.tanggal, true) + '</span>') +
      listCard('KGB & Kenaikan Pangkat 3 Bulan ke Depan', '#/pengingat', d.kgbKpList, x => (x.jenis === 'KP' ? 'Kenaikan pangkat · ' : 'KGB · ') + x.unit, x => '<span class="date-chip ' + (x.jenis === 'KGB' ? 'yl' : 'teal') + '">' + tgl(x.tanggal, true) + '</span>') +
      '<div class="card pad"><div class="card-h"><h3>Sedang Cuti Hari Ini</h3><span class="pill teal">' + (d.sedangCuti || []).length + ' Pegawai</span></div><div class="stack-s">' +
      ((d.sedangCuti || []).length ? d.sedangCuti.slice(0, 6).map(x => '<a class="li" href="#/profil/' + x.nip + '">' + av(x.nip, x.nama, x.fotoVer, 's') + '<div class="grow ell"><b class="ell">' + e(x.nama) + '</b><small>' + e(x.jenis) + ' · s.d. ' + tgl(x.sampai, true) + '</small></div></a>').join('') : kosong('Tidak ada yang cuti hari ini')) + '</div></div></div>';
    Foto.hydrate(box);
  }
  function listCard(judul, link, list, sub, kanan) {
    return '<div class="card pad"><div class="card-h"><h3>' + e(judul) + '</h3><a class="link" href="' + link + '">Lihat semua</a></div><div class="stack-s">' +
      ((list || []).length ? list.map(x => '<a class="li" href="#/profil/' + x.nip + '">' + av(x.nip, x.nama, x.fotoVer, 's') + '<div class="grow ell"><b class="ell">' + e(x.nama) + '</b><small class="ell" style="display:block">' + e(sub(x)) + '</small></div>' + kanan(x) + '</a>').join('') : kosong('Tidak ada')) + '</div></div>';
  }
  function eksporDash(d) {
    const rows = [['Pegawai aktif', d.total], ['PNS', d.status.PNS || 0], ['PPPK', d.status.PPPK || 0], ['CPNS', d.status.CPNS || 0], ['Cuti menunggu', d.cutiMenunggu], ['Tenggat bulan ini', d.tenggatBulanIni], ['Pensiun 12 bulan', d.pensiun12]]
      .map(r => ({ Indikator: r[0], Nilai: r[1] }));
    eksporExcel('Dashboard SIMPEG ' + (d.unitNama || '') + ' ' + today(), {
      Ringkasan: rows, Golongan: Object.keys(d.gol).map(k => ({ Golongan: k, Jumlah: d.gol[k] })), 'Jenis Jabatan': Object.keys(d.jenisJabatan).map(k => ({ Jenis: k, Jumlah: d.jenisJabatan[k] })),
      'Unit Kerja': d.perUnit.map(u => ({ Unit: u.nama, Jumlah: u.jumlah })), Usia: Object.keys(d.usia).map(k => ({ Kelompok: k, PNS: d.usia[k].PNS, PPPK: d.usia[k].PPPK })),
      Pendidikan: Object.keys(d.pendidikan).map(k => ({ Pendidikan: k, Jumlah: d.pendidikan[k] }))
    });
  }

  /* ---------- Dashboard pegawai ---------- */
  function dashPegawai(el) {
    const me = App.me;
    el.innerHTML = '<div class="page-h"><div><h1>Halo, ' + e((me.namaSingkat || me.nama || '').split(' ')[0]) + ' 👋</h1><p>' + e(me.jabatan || '') + ' · ' + e(me.unitNama || '') + '</p></div>' +
      (App.pegawaiTerhubung ? '<button class="btn pri" onclick="location.hash=\'#/cuti\';setTimeout(()=>CutiForm.buka(),60)">' + ic('plus') + 'Ajukan Cuti</button>' : '') + '</div><div id="dp-isi"><div class="grid g3">' + skel(3, 'sk-card') + '</div></div>';
    if (!App.pegawaiTerhubung) { $('#dp-isi', el).innerHTML = '<div class="card pad">' + kosong('Akses Darurat', 'Akun darurat tidak terhubung ke data pegawai. Buka menu Pengaturan untuk membuat akun Super Admin pribadi.', '<a class="btn pri" href="#/pengaturan/akun">Kelola Akun</a>') + '</div>'; return; }
    let cuti = null, tugas = null, dok = null;
    const gb = () => {
      const box = $('#dp-isi', el); if (!box || !cuti) return;
      const s = cuti.saldo || {}, last = (cuti.pengajuan || [])[0];
      box.innerHTML = '<div class="grid g3" style="margin-bottom:16px">' +
        '<div class="card pad"><div class="card-h"><div><h3>Sisa Cuti Tahunan</h3><p>Tahun ' + (s.tahun || '') + '</p></div><span class="stat"><span class="ic yl">' + ic('calcheck', 's') + '</span></span></div><div class="stat" style="padding:0"><div class="v">' + (s.sisa || 0) + ' <span class="small muted">hari</span></div>' +
        '<div class="flex wrap small"><span class="tag-gray">N: ' + (s.sisaN || 0) + '</span><span class="tag-gray">N-1: ' + (s.sisaN1 || 0) + '</span><span class="tag-gray">N-2: ' + (s.sisaN2 || 0) + '</span>' + (s.menunggu ? '<span class="pill wait">' + s.menunggu + ' hari menunggu</span>' : '') + '</div></div></div>' +
        '<div class="card pad"><div class="card-h"><h3>Pengajuan Terakhir</h3><a class="link" href="#/cuti">Semua</a></div>' + (last ? '<div class="stack-s"><div class="flex between"><b>' + e(last.jenisNama) + '</b>' + pillCuti(last.Status) + '</div><div class="small muted">' + tgl(last.Tgl_Mulai, true) + ' – ' + tgl(last.Tgl_Selesai, true) + ' · ' + last.Jumlah_Hari + ' hari</div>' + langkahCuti(last) + '</div>' : kosong('Belum ada pengajuan')) + '</div>' +
        '<div class="card pad"><div class="card-h"><h3>Kelengkapan Berkas</h3><a class="link" href="#/profil/' + me.nip + '?tab=dokumen">Lengkapi</a></div>' + (dok && dok.kelengkapan ? '<div class="stat" style="padding:0"><div class="v">' + dok.kelengkapan.persen + '%</div><div class="prog ' + (dok.kelengkapan.persen >= 100 ? 'ok' : '') + '"><i style="width:' + dok.kelengkapan.persen + '%"></i></div><div class="small muted">' + dok.kelengkapan.ada.length + ' dari ' + dok.kelengkapan.wajib.length + ' dokumen wajib</div>' + (dok.kelengkapan.wajib.filter(w => !dok.kelengkapan.ada.includes(w)).length ? '<div class="xs muted">Belum ada: ' + e(dok.kelengkapan.wajib.filter(w => !dok.kelengkapan.ada.includes(w)).join(', ')) + '</div>' : '') + '</div>' : skel(2)) + '</div></div>' +
        '<div class="grid g2"><div class="card pad"><div class="card-h"><h3>Pengingat Saya</h3></div><div class="stack-s">' + ((tugas && tugas.tugas.length) ? tugas.tugas.map(t => '<a class="li" href="' + e(t.link) + '">' + ic(t.penting ? 'alert' : 'alarm', 's') + '<div class="grow"><b>' + e(t.judul) + '</b></div>' + ic('right', 's') + '</a>').join('') : kosong('Tidak ada pengingat', 'KGB, kenaikan pangkat, dan pensiun Anda akan muncul di sini.')) + '</div></div>' +
        '<div class="card pad"><div class="card-h"><h3>Akses Cepat</h3></div><div class="grid g2 keep2">' +
        [['#/profil/' + me.nip, 'user', 'Profil & Riwayat'], ['#/cuti', 'calcheck', 'Cuti & Izin'], ['#/arsip', 'folder', 'Dokumen Saya'], ['#/kalender', 'cal', 'Kalender Cuti']].map(x => '<a class="li" href="' + x[0] + '" style="flex-direction:column;align-items:flex-start;gap:8px;padding:16px"><span class="ic yl stat" style="padding:0"><span class="ic yl" style="width:34px;height:34px;border-radius:50%;display:grid;place-items:center">' + ic(x[1], 's') + '</span></span><b>' + x[2] + '</b></a>').join('') + '</div></div></div>';
    };
    API.watch('pg:dpc', 'cuti.saya', {}, d => { cuti = d; gb(); });
    API.watch('pg:dpt', 'tugas.list', {}, d => { tugas = d; App.setTugas(d); gb(); });
    API.watch('pg:dpd', 'dok.list', { nip: me.nip }, d => { dok = d; gb(); });
  }
})();
