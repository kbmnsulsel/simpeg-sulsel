/* Arsip Dokumen: pencarian, filter, kartu berkas, unggah, verifikasi, unduh. */
'use strict';
(function () {
  const P = window.Pages || (window.Pages = {});
  P.arsip = {
    judul: 'Arsip Dokumen',
    render(el, params, q) {
      const f = { cari: '', jenis: q.jenis || '', status: q.status || '', unit: App.unitAktif(), nip: App.manajer || App.is('ATASAN') ? '' : App.me.nip };
      let data = null;
      el.innerHTML = '<div class="page-h"><div><h1>Arsip Dokumen</h1><p>Dokumen kepegawaian tersimpan aman di Google Drive instansi (tidak dibagikan publik).</p></div><button class="btn pri" id="ar-up">' + ic('upload') + 'Unggah Dokumen</button></div>' +
        '<div class="card pad-s" style="margin-bottom:16px"><div class="flex wrap"><div class="search grow" style="min-width:200px"><input class="inp" id="ar-q" placeholder="Cari nama pegawai, NIP, nomor, atau nama berkas…">' + ic('search', 's') + '</div>' +
        '<select class="sel" id="ar-j" style="width:200px">' + opsi((App.ref.REF_JENIS_DOKUMEN || []).map(j => j.Nama), f.jenis, 'Semua jenis') + '</select>' +
        '<select class="sel" id="ar-s" style="width:170px">' + opsi([['Menunggu', 'Menunggu verifikasi'], ['Disetujui', 'Terverifikasi'], ['Ditolak', 'Ditolak']], f.status, 'Semua status') + '</select>' +
        (App.me.cakupan === 'ALL' ? '<select class="sel" id="ar-u" style="width:210px">' + opsi(App.units().map(u => [u.Kode_Unit, u.Nama_Unit]), f.unit, 'Semua unit') + '</select>' : '') + '</div></div><div id="ar-isi">' + skel(6) + '</div>';
      const tampil = () => {
        const box = $('#ar-isi', el); if (!data || !box) return;
        box.innerHTML = data.rows.length ? '<div class="cards">' + data.rows.map(kartu).join('') + '</div>' + (data.total > data.rows.length ? '<p class="small muted center" style="margin-top:12px">Menampilkan ' + data.rows.length + ' dari ' + data.total + ' dokumen. Persempit pencarian.</p>' : '') :
          '<div class="card">' + kosong('Belum ada dokumen', 'Unggah SK, ijazah, sertifikat, dan dokumen lain agar mudah dicari.', '<button class="btn pri" data-up>' + ic('upload') + 'Unggah Dokumen</button>') + '</div>';
      };
      const kartu = r => {
        const exp = r.sisaHari != null && r.sisaHari <= 60, pdf = /pdf/.test(r.Mime);
        return '<article class="pcard" style="cursor:default"><div class="top"><span class="ic ' + (pdf ? 'red' : 'blue') + '" style="width:36px;height:36px;border-radius:10px;display:grid;place-items:center">' + ic(pdf ? 'file' : 'camera', 's') + '</span><span class="grow"></span>' + pillDok(r.Status_Verifikasi) + '</div>' +
          '<div style="margin:12px 0 4px" class="b">' + e(r.Jenis_Dokumen) + '</div><div class="small muted ell" title="' + e(r.Nama_File) + '">' + e(r.Nama_File) + '</div>' +
          '<div class="panel" style="margin:12px 0"><div><small>Pegawai</small><b>' + e(r.nama) + '</b></div><div><small>Nomor</small><b>' + e(r.Nomor || '—') + '</b></div></div>' +
          '<div class="flex wrap small muted" style="gap:6px">' + ic('clock', 's') + relatif(r.Diunggah_Pada) + ' · ' + Math.round((r.Ukuran || 0) / 1024) + ' KB' + (r.Tgl_Berakhir ? '<span class="date-chip ' + (exp ? (r.sisaHari < 0 ? 'red' : 'yl') : '') + '">' + (r.sisaHari < 0 ? 'Berakhir ' + tgl(r.Tgl_Berakhir, true) : 'Berakhir ' + r.sisaHari + ' hari lagi') + '</span>' : '') + '</div>' +
          (r.Status_Verifikasi === 'Ditolak' && r.Catatan ? '<div class="xs" style="color:var(--bad);margin-top:6px">' + e(r.Catatan) + '</div>' : '') +
          '<div class="flex" style="margin-top:12px"><button class="btn sm grow" data-open="' + r.ID + '">' + ic('eye', 's') + 'Buka</button>' + (r.bolehVerif ? '<button class="btn sm pri" data-ver="' + r.ID + '">Verifikasi</button>' : '') + (r.bolehHapus ? '<button class="ib" style="width:32px;height:32px" data-del="' + r.ID + '" aria-label="Hapus">' + ic('trash', 's') + '</button>' : '') + '</div></article>';
      };
      const muat = () => { API.stopWatch('pg:ar'); API.watch('pg:ar', 'dok.list', { cari: f.cari, jenis: f.jenis, status: f.status, unit: f.unit, nip: f.nip, batas: 300 }, d => { data = d; tampil(); }); };
      $('#ar-q', el).oninput = debounce(ev => { f.cari = ev.target.value.trim(); muat(); }, 350);
      $('#ar-j', el).onchange = ev => { f.jenis = ev.target.value; muat(); };
      $('#ar-s', el).onchange = ev => { f.status = ev.target.value; muat(); };
      const u = $('#ar-u', el); if (u) u.onchange = () => { f.unit = u.value; muat(); };
      $('#ar-up', el).onclick = () => DokForm.buka(App.pegawaiTerhubung && !App.manajer ? App.me.nip : '');
      el.onclick = async ev => {
        if (ev.target.closest('[data-up]')) return DokForm.buka(App.pegawaiTerhubung && !App.manajer ? App.me.nip : '');
        const o = ev.target.closest('[data-open]'); if (o) { toast('Membuka berkas…', 'info'); const r = await API.call('dok.download', { id: o.dataset.open }); if (r.success) unduhB64(r.data.b64, r.data.name, r.data.mime); return; }
        const v = ev.target.closest('[data-ver]'); if (v) {
          const d = data.rows.find(x => x.ID === v.dataset.ver);
          const m = modal('<h2>Verifikasi dokumen</h2><p class="muted">' + e(d.Jenis_Dokumen) + ' · ' + e(d.nama) + '</p><button class="btn sm" id="vf-open">' + ic('eye', 's') + 'Buka berkas dulu</button><div class="fld" style="margin-top:14px"><label>Catatan (wajib bila ditolak)</label><textarea class="ta" id="vf-c"></textarea></div><div class="mf"><button class="btn danger" id="vf-no">Tolak</button><button class="btn pri" id="vf-ok">Setujui</button></div>');
          $('#vf-open', m.el).onclick = async () => { const r = await API.call('dok.download', { id: d.ID }); if (r.success) unduhB64(r.data.b64, r.data.name, r.data.mime); };
          const kirim = async setuju => { const c = $('#vf-c', m.el).value.trim(); if (!setuju && !c) { $('#vf-c', m.el).classList.add('err'); return; } const r = await API.write('dok.verify', { id: d.ID, setuju, catatan: c }); if (r.success) { toast(r.message); Layer.close(m); } };
          $('#vf-ok', m.el).onclick = () => kirim(true); $('#vf-no', m.el).onclick = () => kirim(false);
          return;
        }
        const dl = ev.target.closest('[data-del]'); if (dl && await konfirmasi('Hapus dokumen?', 'Berkas dipindah ke Sampah Google Drive (masih bisa dipulihkan 30 hari).', { ok: 'Hapus', bahaya: true })) { const r = await API.write('dok.del', { id: dl.dataset.del }); if (r.success) toast(r.message); }
      };
      muat();
    }
  };
})();

/* ---------- Formulir unggah dokumen ---------- */
const DokForm = {
  buka(nip) {
    const jenis = (App.ref.REF_JENIS_DOKUMEN || []).filter(j => j.Aktif !== 'TIDAK');
    const pegList = API.ambilCache('peg.list', {});
    const ops = pegList ? pegList.d.r.map(r => { const o = {}; pegList.d.h.forEach((k, i) => o[k] = r[i]); return o; }).filter(p => p.Status_Aktif === 'Aktif') : [];
    const pilihPeg = !nip && App.manajer;
    const m = drawer('Unggah Dokumen', App.is('ADMIN') ? 'Dokumen dari admin langsung terverifikasi' : 'Dokumen diverifikasi admin kepegawaian unit', '<form id="df" class="stack">' +
      (pilihPeg ? fld('Pegawai', '<input class="inp" name="nip" list="df-peg" placeholder="Ketik NIP atau nama"><datalist id="df-peg">' + ops.map(p => '<option value="' + e(p.NIP) + '">' + e(namaL(p)) + '</option>').join('') + '</datalist>', { req: true }) : '<input type="hidden" name="nip" value="' + e(nip || App.me.nip) + '">') +
      fld('Jenis dokumen', '<select class="sel" name="jenis" id="df-j">' + opsi(jenis.map(j => j.Nama), '', 'Pilih jenis') + '</select>', { req: true }) +
      '<div class="form-grid">' + fld('Nomor dokumen', '<input class="inp" name="nomor">') + fld('Tanggal terbit', '<input class="inp" type="date" name="tglTerbit">') + '</div>' +
      '<div id="df-exp" class="hide">' + fld('Berlaku sampai', '<input class="inp" type="date" name="tglBerakhir">', { req: true, hint: 'Pengingat dikirim sebelum dokumen berakhir.' }) + '</div>' +
      dropzone('df-drop', 'Klik atau seret berkas ke sini') + fld('Catatan', '<input class="inp" name="catatan">') + '</form>',
      '<button class="btn" data-close>Batal</button><button class="btn pri" id="df-ok">' + ic('upload', 's') + 'Unggah</button>');
    const dz = pasangDrop(m.el, 'df-drop');
    $('#df-j', m.el).onchange = ev => { const j = jenis.find(x => x.Nama === ev.target.value); $('#df-exp', m.el).classList.toggle('hide', !(j && j.Punya_Masa_Berlaku === 'YA')); };
    $('#df-ok', m.el).onclick = async () => {
      const d = formData(m.el); let file;
      if (!/^\d{18}$/.test(d.nip)) return toast('Pilih pegawai (NIP 18 digit).', 'err');
      if (!d.jenis) return toast('Pilih jenis dokumen.', 'err');
      try { file = await dz.ambil(); } catch (er) { return toast(er.message, 'err'); }
      if (!file) return toast('Pilih berkas yang akan diunggah.', 'err');
      const b = $('#df-ok', m.el); sibuk(b, true, 'Mengunggah…');
      const r = await API.write('dok.upload', Object.assign(d, { file }));
      sibuk(b, false);
      if (r.success) { toast(r.message); Layer.close(m); }
    };
  }
};
window.DokForm = DokForm;
