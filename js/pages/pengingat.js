/* Pengingat Tenggat: KGB, kenaikan pangkat, pensiun (checklist berkas), dokumen berakhir. */
'use strict';
(function () {
  const P = window.Pages || (window.Pages = {});
  const JENIS = [['KGB', 'KGB'], ['KP', 'Kenaikan Pangkat'], ['PENSIUN', 'Pensiun'], ['DOKUMEN', 'Dokumen']];
  P.pengingat = {
    judul: 'Pengingat Tenggat',
    render(el, params, q) {
      let jenis = q.jenis || 'KGB', unit = App.unitAktif(), bulan = q.bulan || '', data = null, buka = {};
      el.innerHTML = '<div class="split"><div><div class="page-h"><div><h1>Pengingat Tenggat</h1><p>Pantau jatuh tempo KGB, Kenaikan Pangkat, Pensiun, dan kelengkapan dokumen pegawai.</p></div>' +
        '<div class="flex wrap">' + (App.me.cakupan === 'ALL' ? '<select class="sel" id="rm-u" style="width:220px">' + opsi(App.units().map(u => [u.Kode_Unit, u.Nama_Unit]), unit, 'Semua Unit Kerja') + '</select>' : '') +
        '<input class="inp" type="month" id="rm-b" value="' + bulan + '" style="width:170px" title="Saring per bulan jatuh tempo (kosongkan untuk semua)"></div></div>' +
        '<div class="chips" id="rm-chips" style="margin-bottom:16px"></div><div id="rm-isi">' + skel(5) + '</div></div><div id="rm-side"></div></div>';
      const tampil = () => {
        if (!data) return;
        $('#rm-chips', el).innerHTML = JENIS.map(j => '<button data-j="' + j[0] + '" class="' + (jenis === j[0] ? 'on' : '') + '">' + j[1] + (data.ringkas.perJenis[j[0]] ? ' <span class="n">' + data.ringkas.perJenis[j[0]] + '</span>' : '') + '</button>').join('');
        const rows = data.rows.filter(r => r.Jenis === jenis);
        $('#rm-isi', el).innerHTML = rows.length ? '<div class="tblw"><table class="tbl"><thead><tr><th>Pegawai</th><th>Jatuh Tempo</th><th>Tahap</th><th>Status</th><th class="right">Aksi</th></tr></thead><tbody>' + rows.map(r => baris(r)).join('') + '</tbody></table></div>' :
          '<div class="card">' + kosong('Tidak ada tenggat ' + JENIS.find(j => j[0] === jenis)[1].toLowerCase(), 'Tenggat muncul otomatis sesuai tahap pengingat (dipindai setiap pagi pukul 06.00).') + '</div>';
        const rk = data.ringkas, tahap = Object.keys(rk.perTahap).filter(k => k.indexOf(jenis + '|') === 0).map(k => [k.split('|')[1], rk.perTahap[k]]);
        const maxT = Math.max(1, ...tahap.map(t => t[1]));
        $('#rm-side', el).innerHTML = '<div class="card pad" style="margin-bottom:16px"><h3 style="margin:0 0 12px;font-size:17px">Ringkasan Tenggat</h3><div class="grid g2 keep2"><div class="panel" style="background:var(--bad-bg);border:1px solid var(--bad-bd)"><div class="small" style="color:var(--bad)">Lewat Jatuh Tempo</div><div class="bb" style="font-size:24px;color:var(--bad)">' + rk.lewat + '</div></div><div class="panel" style="background:var(--yl-l);border:1px solid #FDE68A"><div class="small" style="color:#854D0E">Diproses</div><div class="bb" style="font-size:24px">' + rk.diproses + '</div></div></div></div>' +
          '<div class="card pad" style="margin-bottom:16px"><h3 style="margin:0 0 12px;font-size:17px">Distribusi Tahap</h3><div class="stack-s">' + (tahap.length ? tahap.map(t => '<div class="hbar"><div class="r"><span>Tahap ' + e(t[0]) + '</span><span>' + t[1] + ' Pegawai</span></div><div class="prog ' + (t[0] === 'Lewat' ? 'red' : /12/.test(t[0]) ? 'teal' : '') + '"><i style="width:' + (t[1] / maxT * 100) + '%"></i></div></div>').join('') : '<span class="small muted">Belum ada.</span>') + '</div></div>' +
          '<div class="notice">' + ic('info') + '<div><b>Pengingat Otomatis</b>Notifikasi dikirim kepada admin unit dan pegawai pada tahap ' + e(App.setting.PENGINGAT_PENSIUN_BULAN || '12,6,3') + ' bulan sebelum pensiun, ' + e(App.setting.PENGINGAT_KGB_BULAN || '3,2,1') + ' bulan sebelum KGB. ' + (data.scanTerakhir ? 'Pindai terakhir ' + tglJam(data.scanTerakhir) + '.' : '') + '</div></div>' +
          (App.is('SA') ? '<button class="btn block" id="rm-scan" style="margin-top:12px">' + ic('refresh', 's') + 'Pindai Ulang Sekarang</button>' : '');
        Foto.hydrate(el);
      };
      const baris = r => {
        const stc = r.Status === 'Selesai' ? 'ok' : r.Status === 'Diproses' ? 'wait' : r.Status === 'Diabaikan' ? 'gray' : 'bad';
        const tahapCls = r.Tahap === 'Lewat' ? 'red' : /^(1|2|3) bulan|hari/.test(r.Tahap) ? 'red' : /^6/.test(r.Tahap) ? 'yl' : 'gray';
        const ck = r.Checklist || [], ok = ck.filter(c => c.ok).length;
        return '<tr class="' + (r.lewat ? 'lewat' : '') + '"><td><a class="who" href="#/profil/' + r.NIP + '">' + av(r.NIP, r.nama, r.fotoVer, 's') + '<span style="min-width:0"><b class="ell">' + e(r.nama) + '</b><small class="mono">NIP. ' + e(r.NIP) + '</small><small style="display:block">' + e(r.unitNama) + '</small></span></a>' +
          (r.Jenis === 'PENSIUN' ? '<button class="link xs" data-ck="' + r.ID + '" style="margin-top:4px">' + ic(buka[r.ID] ? 'up' : 'down', 's') + ' Checklist ' + ok + '/' + ck.length + '</button>' : '') + (r.Jenis === 'DOKUMEN' ? '<div class="xs muted">' + e(String(r.Kunci).split('|').slice(-1)[0]) + '</div>' : '') + '</td>' +
          '<td class="nowrap ' + (r.lewat ? 'b' : '') + '" style="' + (r.lewat ? 'color:var(--bad)' : '') + '">' + (r.lewat ? ic('alert', 's') + ' ' : '') + tgl(r.Tgl_Jatuh_Tempo, true) + '</td>' +
          '<td><span class="date-chip ' + tahapCls + '">' + e(r.Tahap) + '</span></td><td><span class="pill ' + stc + '">' + e(r.Status) + '</span>' + (r.Catatan ? '<div class="xs muted" style="max-width:180px">' + e(r.Catatan) + '</div>' : '') + '</td>' +
          '<td class="right">' + (r.bolehUbah ? '<button class="btn sm ' + (r.Status === 'Baru' ? 'pri' : '') + '" data-tl="' + r.ID + '">Tindak Lanjut</button>' : '') + '</td></tr>' +
          (buka[r.ID] && r.Jenis === 'PENSIUN' ? '<tr class="exp"><td colspan="5"><div class="panel" style="background:#F6F8FA"><div class="flex between" style="margin-bottom:10px"><b class="flex">' + ic('task', 's') + 'Checklist Berkas Pensiun</b><span class="small muted">' + ok + ' dari ' + ck.length + ' berkas lengkap</span></div><div class="grid g5">' +
            ck.map((c, i) => '<label class="card pad-s flex" style="cursor:pointer"><input type="checkbox" class="cbx" data-cki="' + r.ID + '|' + i + '" ' + (c.ok ? 'checked' : '') + ' ' + (r.bolehUbah ? '' : 'disabled') + '><span class="small">' + e(c.n) + (c.w ? '' : ' <span class="muted2">(opsional)</span>') + '</span></label>').join('') + '</div></div></td></tr>' : '');
      };
      const muat = () => { API.stopWatch('pg:rem'); API.watch('pg:rem', 'rem.list', { unit, bulan }, d => { data = d; tampil(); }, { maxAge: 20000 }); };
      el.onclick = async ev => {
        const c = ev.target.closest('[data-j]'); if (c) { jenis = c.dataset.j; return tampil(); }
        const k = ev.target.closest('[data-ck]'); if (k) { buka[k.dataset.ck] = !buka[k.dataset.ck]; return tampil(); }
        const t = ev.target.closest('[data-tl]'); if (t) return tindak(data.rows.find(r => r.ID === t.dataset.tl));
        if (ev.target.closest('#rm-scan')) { toast('Memindai…', 'info'); const r = await API.write('rem.scan', {}); if (r.success) toast(r.message); }
      };
      el.onchange = async ev => {
        if (ev.target.id === 'rm-u') { unit = ev.target.value; muat(); }
        if (ev.target.id === 'rm-b') { bulan = ev.target.value; muat(); }
        if (ev.target.dataset.cki) {
          const [id, i] = ev.target.dataset.cki.split('|'), r = data.rows.find(x => x.ID === id);
          r.Checklist[i].ok = ev.target.checked; tampil();                                   // optimistis
          const res = await API.write('rem.update', { id, checklist: r.Checklist, status: r.Status === 'Baru' ? 'Diproses' : undefined }, { silent: true });
          if (!res.success) { r.Checklist[i].ok = !ev.target.checked; tampil(); toast(res.message || 'Gagal menyimpan.', 'err'); }
        }
      };
      async function tindak(r) {
        const m = drawer('Tindak Lanjut', r.nama + ' · ' + JENIS.find(j => j[0] === r.Jenis)[1] + ' ' + tgl(r.Tgl_Jatuh_Tempo), '<form class="stack">' +
          fld('Status', '<div class="seg" id="tl-s">' + ['Baru', 'Diproses', 'Selesai', 'Diabaikan'].map(s => '<button type="button" data-s="' + s + '" class="' + (s === r.Status ? 'on' : '') + '">' + s + '</button>').join('') + '</div>') +
          fld('Catatan tindak lanjut', '<textarea class="ta" name="catatan" placeholder="mis. Usulan KGB sudah dikirim ke Kanwil, no. surat …">' + e(r.Catatan || '') + '</textarea>') +
          '<a class="btn" href="#/profil/' + r.NIP + '">' + ic('user', 's') + 'Buka profil pegawai</a></form>', '<button class="btn" data-close>Batal</button><button class="btn pri" id="tl-ok">Simpan</button>');
        let s = r.Status; $('#tl-s', m.el).onclick = ev => { const b = ev.target.closest('[data-s]'); if (!b) return; s = b.dataset.s; $$('#tl-s button', m.el).forEach(x => x.classList.toggle('on', x === b)); };
        $('#tl-ok', m.el).onclick = async () => { const res = await API.write('rem.update', { id: r.ID, status: s, catatan: $('[name=catatan]', m.el).value }); if (res.success) { toast(res.message); Layer.close(m); } };
      }
      muat();
    }
  };
})();
