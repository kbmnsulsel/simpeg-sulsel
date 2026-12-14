# SIMPEG Sulsel — Frontend

Aplikasi Kepegawaian Kanwil ATR/BPN Sulawesi Selatan (v1.0.0). Frontend statis (HTML/CSS/JS tanpa build) untuk GitHub Pages, terpasang sebagai PWA.

- Backend: Google Apps Script (REST API JSON), berkas `.gs` diserahkan terpisah dan **tidak** disimpan di repository ini.
- Satu-satunya konfigurasi: `js/config.js` berisi URL `/exec` Web App. Tidak ada rahasia di repository ini.

## Struktur

```
index.html        halaman tunggal (router #/…)
manifest.json     identitas PWA
sw.js             service worker (aset statis; data selalu dari server)
css/style.css     sistem desain
icons/            ikon PWA
js/config.js      URL backend
js/api.js         klien API: cache lokal, gabung permintaan, Perf.table()
js/ui.js          komponen UI
js/app.js         shell, menu, router, polling
js/pages/*.js     halaman: dashboard, pegawai, profil, duk, pengingat, arsip, cuti, lain, pengaturan, wa
```

## Memperbarui

```bash
git add .
git commit -m "Update"
git push
```

Naikkan `?v=` di `index.html` dan `VERSI` di `sw.js` setiap rilis agar browser memuat berkas baru.

Panduan lengkap: `PANDUAN-INSTALASI.md`.
