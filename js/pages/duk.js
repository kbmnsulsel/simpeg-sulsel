/* DUK — Daftar Urut Kepangkatan (otomatis dari data pangkat & TMT). */
'use strict';
(function () {
  const P = window.Pages || (window.Pages = {});
  P.duk = {
    judul: 'DUK',
    boleh: () => App.manajer,
    render(el) {
      let unit = App.unitAktif() || (App.me.cakupan === 'ALL' ? '' : App.me.cakupan), data = null, q = '';
      el.innerHTML = '<div class="page-h"><div><h1>Daftar Urut Kepangkatan</h1><p>Disusun otomatis: pangkat → TMT pangkat → jabatan → masa kerja → diklat → pendidikan → usia. PPPK tidak termasuk DUK.</p></div>' +
        '<div class="flex wrap">' + (App.me.cakupan === 'ALL' ? '<select class="sel" id="dk-u" style="width:250px">' + opsi(App.units().map(u => [u.Kode_Unit, u.Nama_Unit]), unit, 'Gabungan seluruh Sulsel') + '</select>' : '') +
        '<div class="search" style="width:220px"><input class="inp" id="dk-q" placeholder="Cari nama / NIP…">' + ic('search', 's') + '</div>' +
        '<button class="ib" id="dk-x" title="Unduh Excel">' + ic('dl') + '</button><button class="ib" id="dk-p" title="Cetak / PDF">' + ic('print') + '</button></div></div><div id="dk-isi">' + skel(10) + '</div>';
      const muat = () => { API.stopWatch('pg:duk'); API.watch('pg:duk', 'duk.list', { unit }, d => { data = d; tampil(); }, { maxAge: 60000 }); };
      const tampil = () => {
        const box = $('#dk-isi', el); if (!box || !data) return;
        const rows = data.rows.filter(r => !q || (r.nip + ' ' + r.nama + ' ' + r.jabatan).toLowerCase().includes(q));
        box.innerHTML = rows.length ? '<div class="tblw"><table class="tbl"><thead><tr><th class="num">No</th><th>Nama / NIP</th><th>Pangkat / Gol</th><th>TMT Pangkat</th><th>Jabatan</th><th class="num">Masa Kerja</th><th>Diklat</th><th>Pendidikan</th><th class="num">Usia</th>' + (!unit ? '<th>Unit</th>' : '') + '</tr></thead><tbody>' +
          rows.map(r => '<tr><td class="num b">' + r.no + '</td><td><a class="who" href="#/profil/' + r.nip + '">' + av(r.nip, r.nama, r.fotoVer, 's') + '<span><b>' + e(r.nama) + '</b><small class="mono">' + e(r.nip) + '</small></span></a></td><td>' + e(r.pangkat) + '</td><td class="nowrap">' + tgl(r.tmtPangkat, true) + '</td><td>' + e(r.jabatan) + '<div class="xs muted">TMT ' + tgl(r.tmtJabatan, true) + '</div></td><td class="num">' + r.masaKerja + ' th</td><td class="small">' + e(r.diklat || '—') + '</td><td class="small">' + e(r.pendidikan || '—') + '</td><td class="num">' + r.usia + '</td>' + (!unit ? '<td class="small">' + e(r.unit) + '</td>' : '') + '</tr>').join('') +
          '</tbody></table></div><p class="xs muted" style="margin-top:10px">' + rows.length + ' pegawai · ' + e(data.unitNama) + ' · per ' + tgl(data.tanggal) + '</p>' : '<div class="card">' + kosong('Belum ada data DUK') + '</div>';
        Foto.hydrate(box);
      };
      const u = $('#dk-u', el); if (u) u.onchange = () => { unit = u.value; $('#dk-isi', el).innerHTML = skel(10); muat(); };
      $('#dk-q', el).oninput = debounce(ev => { q = ev.target.value.toLowerCase(); tampil(); }, 200);
      $('#dk-x', el).onclick = () => data && eksporExcel('DUK ' + data.unitNama + ' ' + data.tanggal, { DUK: data.rows.map(r => ({ No: r.no, NIP: r.nip, Nama: r.nama, 'Pangkat/Gol': r.pangkat, 'TMT Pangkat': r.tmtPangkat, Jabatan: r.jabatan, 'TMT Jabatan': r.tmtJabatan, 'Masa Kerja (th)': r.masaKerja, Diklat: r.diklat, Pendidikan: r.pendidikan, 'Tgl Lahir': r.tglLahir, Usia: r.usia, 'Unit Kerja': r.unit })) });
      $('#dk-p', el).onclick = () => data && cetak('DUK ' + data.unitNama, '<h1>DAFTAR URUT KEPANGKATAN PEGAWAI NEGERI SIPIL</h1><h2>' + e(data.unitNama) + ' · Keadaan ' + tgl(data.tanggal) + '</h2><table><thead><tr><th>No</th><th>Nama / NIP</th><th>Pangkat/Gol</th><th>TMT</th><th>Jabatan</th><th>TMT</th><th>Masa Kerja</th><th>Diklat</th><th>Pendidikan</th><th>Tgl Lahir</th></tr></thead><tbody>' +
        data.rows.map(r => '<tr><td>' + r.no + '</td><td>' + e(r.nama) + '<br>' + e(r.nip) + '</td><td>' + e(r.pangkat) + '</td><td>' + tgl(r.tmtPangkat, true) + '</td><td>' + e(r.jabatan) + '</td><td>' + tgl(r.tmtJabatan, true) + '</td><td>' + r.masaKerja + ' th</td><td>' + e(r.diklat) + '</td><td>' + e(r.pendidikan) + '</td><td>' + tgl(r.tglLahir, true) + '</td></tr>').join('') + '</tbody></table>');
      muat();
    }
  };
})();
