# Panduan Instalasi SIMPEG Sulsel v1.0.0

Aplikasi Kepegawaian Kanwil ATR/BPN Sulawesi Selatan dan 24 Kantor Pertanahan.
Arsitektur: **backend Google Apps Script** (REST API JSON + Google Sheets/Drive) dan **frontend statis di GitHub Pages** (PWA, bisa dipasang di HP).

Waktu pemasangan ±45–60 menit. Kerjakan di laptop/komputer.

---

## Daftar isi

1. Yang perlu disiapkan
2. Tahap A — Backend (Google Apps Script)
3. Tahap B — Frontend (GitHub Pages)
4. Tahap C — Masuk pertama & setelan awal
5. Tahap D — Pasang di HP (PWA)
6. Impor data dari aplikasi/spreadsheet lama & cutover
7. Notifikasi WhatsApp (Fonnte) & Email
8. Rahasia & keamanan
9. Performa, kuota, dan pemanas server
10. Cara memperbarui versi
11. Rollback
12. Nilai aturan yang wajib diverifikasi
13. Jika ada masalah
14. Batasan yang perlu diketahui

---

## 1. Yang perlu disiapkan

| Kebutuhan | Keterangan |
|---|---|
| Akun Google (Gmail biasa) | Menjadi **pemilik** aplikasi. Spreadsheet, folder Drive, surat PDF, dan email notifikasi memakai akun ini. Gunakan akun khusus kantor, bukan akun pribadi. |
| Akun GitHub | Untuk menerbitkan frontend. Gratis. |
| Git | Untuk mengirim folder frontend ke GitHub. |
| Berkas backend | 15 berkas: `appsscript.json` + 14 berkas `.gs` (dikirim terpisah). |
| Berkas frontend | `simpeg-sulsel-frontend-v1.0.0.zip` (isi = folder yang di-push ke GitHub). |
| (Opsional) Akun Fonnte | Untuk notifikasi WhatsApp. |

> Panduan interaktif (tombol **Salin nama** / **Salin isi** per berkas, centang kemajuan) tersedia sebagai halaman Artifact **Panduan Pasang SIMPEG Sulsel**. Isinya sama dengan dokumen ini.

---

## 2. Tahap A — Backend (Google Apps Script)

### A1. Buat proyek
1. Masuk ke browser dengan akun Google pemilik aplikasi.
2. Buka https://script.google.com/home/projects/create
3. Ganti judul **Proyek tanpa judul** menjadi `SIMPEG Sulsel Backend`.

### A2. Tampilkan `appsscript.json`
**⚙ Setelan proyek** → centang **Tampilkan file manifes "appsscript.json" di editor** → kembali ke **Editor**.

### A3. Tempel 15 berkas, urutannya:

| No | Berkas | Isi singkat |
|---|---|---|
| 1 | `appsscript.json` | Sudah ada — **ganti isinya saja** |
| 2 | `Config.gs` | **Ganti nama** `Kode.gs` bawaan menjadi `Config`, lalu tempel isinya |
| 3 | `Core.gs` | Keamanan, token login, cache, pintu masuk API |
| 4 | `Db.gs` | Penghubung Google Sheets |
| 5 | `Auth.gs` | Login NIP + sandi, akses darurat, akun |
| 6 | `Pegawai.gs` | Data pegawai, riwayat, foto, usulan & mutasi |
| 7 | `Cuti.gs` | Cuti berjenjang, saldo, surat PDF ber-QR |
| 8 | `Dokumen.gs` | Arsip dokumen di Drive |
| 9 | `Pengingat.gs` | Tenggat KGB, kenaikan pangkat, pensiun, dokumen |
| 10 | `Laporan.gs` | DUK, dashboard, notifikasi aplikasi, audit |
| 11 | `Notifikasi.gs` | Antrean WhatsApp & email, blast |
| 12 | `CRM.gs` | CRM kontak |
| 13 | `Pengaturan.gs` | Editor referensi & impor |
| 14 | `Sistem.gs` | Setup, trigger, cadangan, akses darurat |
| 15 | `Seed.gs` | Data awal referensi |

Cara membuat berkas: klik **+** di samping **Berkas** → **Skrip** → ketik nama **tanpa** `.gs` → Enter → tempel isi (Ctrl+A lalu Ctrl+V) → **Ctrl+S**.

### A4. Jalankan `setupAppEnvironment` sekali
1. Buka `Sistem.gs`, pilih fungsi **setupAppEnvironment** → **▷ Jalankan**.
2. **Tinjau izin** → pilih akun → **Lanjutan** → **Buka SIMPEG Sulsel Backend (tidak aman)** → **Izinkan**. (Peringatan ini wajar untuk aplikasi buatan sendiri.)
3. Tunggu Log eksekusi menulis **Setup selesai**.

Fungsi ini membuat:
- Folder Drive `SIMPEG Sulsel` berisi ARSIP (dokumen per pegawai), TEMPLATE (template surat cuti Google Docs), OUTPUT (surat PDF), BACKUP.
- Dua spreadsheet: **Database** (pegawai, riwayat, cuti, pengingat, akun, log) dan **Referensi** (unit kerja, pangkat, jabatan, jenis cuti, hari libur, jenis dokumen, pengaturan).
- Data awal: Kanwil + 24 Kantah, pangkat PNS & golongan PPPK, contoh jabatan + BUP, 6 jenis cuti, 20 jenis dokumen, checklist pensiun.
- Trigger: `tickMenit` (tiap 1 menit), `scanHarian` (06.00 WITA), `backupMingguan` (Minggu 02.00).
- Rahasia di **Script Properties**: `SESSION_SECRET`, `VERIFIKASI_SECRET`, `PEPPER_SANDI`, akses darurat.

Fungsi ini **aman dijalankan ulang**: data dan rahasia yang sudah ada tidak ditimpa.

### A5. Catat kata sandi darurat
Log eksekusi menampilkan:

```
🔐 AKSES DARURAT (catat sekarang — hanya tampil sekali, ganti setelah masuk pertama)
   Nama pengguna : darurat
   Kata sandi    : XXXXXXXXXXXXXXXX
```

Simpan sandi itu. Bila hilang, jalankan fungsi `resetAksesDarurat` untuk membuat sandi baru.

### A6. Terbitkan Web App
**Deploy** → **Deployment baru** → jenis **Aplikasi web** →
- Deskripsi: `v1.0.0`
- Jalankan sebagai: **Saya**
- Yang memiliki akses: **Siapa saja** (bukan "Siapa saja yang memiliki Akun Google")

Klik **Deploy**, salin **URL Aplikasi web** (berakhiran `/exec`).

### A7. Uji
Buka `URL_EXEC?ping` di browser. Berhasil bila tampil teks yang diawali `{"success":true`.

---

## 3. Tahap B — Frontend (GitHub Pages)

### B1. Ekstrak zip
Ekstrak `simpeg-sulsel-frontend-v1.0.0.zip`. Hasilnya folder **`simpeg-sulsel`** yang **langsung** berisi:

```
simpeg-sulsel/              ← folder inilah yang di-git init
├── index.html
├── manifest.json
├── sw.js
├── README.md
├── PANDUAN-INSTALASI.md
├── css/style.css
├── icons/ (3 ikon)
└── js/ (config.js, api.js, ui.js, app.js, pages/…)
```

Tidak ada berkas `.gs` di dalamnya — backend sengaja dipisah.

### B2. Isi `js/config.js`
Buka dengan Notepad, ganti seluruh isi menjadi:

```js
window.APP_CONFIG = { GAS_URL: 'https://script.google.com/macros/s/XXXX/exec' };
```

Ganti `XXXX…/exec` dengan URL dari A6. Hanya nilai ini yang boleh ada di frontend.

### B3. Siapkan Git (sekali seumur komputer)
Pasang Git dari https://git-scm.com/download/win lalu di PowerShell:

```bash
git config --global user.name "Nama Anda"
git config --global user.email "email-akun-github@contoh.com"
```

### B4. Buat repository
https://github.com/new → nama `simpeg-sulsel` → **Public** → **jangan** centang *Add a README file* → **Create repository**.

### B5. Kirim folder ke GitHub
Buka folder `simpeg-sulsel` di File Explorer → klik kolom alamat → ketik `powershell` → Enter.

Pastikan dulu Anda di folder yang benar:

```powershell
dir
```

Wajib terlihat `index.html` di daftar paling atas. Bila yang terlihat justru folder `simpeg-sulsel`, masuk dulu: `cd simpeg-sulsel`.

Lalu satu per satu:

```bash
git init
git add .
git commit -m "SIMPEG Sulsel v1.0.0"
git branch -M main
git remote add origin https://github.com/USERNAME/simpeg-sulsel.git
git push -u origin main
```

Bila diminta password: GitHub tidak menerima sandi akun. Buat **Personal Access Token (classic)** di https://github.com/settings/tokens dengan centang **repo**, lalu tempel token itu sebagai password (layar memang tidak menampilkan apa pun saat ditempel).

> Jangan pernah memakai tombol **Add file → Upload files** di web GitHub: struktur folder `css/`, `js/` akan rusak.

### B6. Aktifkan GitHub Pages
Repository → **Settings** → **Pages** → Source **Deploy from a branch** → Branch **main** / **(root)** → **Save**. Tunggu 1–2 menit; muncul *Your site is live at* `https://USERNAME.github.io/simpeg-sulsel/`. Centang **Enforce HTTPS**.

---

## 4. Tahap C — Masuk pertama & setelan awal

1. **Masuk**: buka alamat situs, isi NIP `darurat` dan sandi dari A5.
2. **Ganti sandi darurat**: **Pengaturan → Keamanan → Ganti Sandi Darurat** (min. 12 karakter, huruf + angka).
3. **Periksa referensi** di **Pengaturan**:
   - **Unit Kerja**: isi `Email_Admin_Unit` tiap Kantah (penerima ringkasan tenggat harian).
   - **Jenis Cuti**, **Hari Libur**, **Aturan & Umum**: sesuaikan dengan ketentuan berlaku (lihat bagian 12).
   - **Pangkat & Jabatan**: tambah jabatan yang belum ada + BUP.
4. **Impor data pegawai**: **Pengaturan → Impor Data → Unduh Template Impor** → isi → seret berkas → pilih sheet & jenis → **Uji Coba (Dry-Run)** → **Simpan Data Valid**. Ulangi untuk riwayat pangkat, jabatan, pendidikan, KGB, saldo cuti.
5. **Buat akun**:
   - Akun Super Admin untuk Anda sendiri: buka profil Anda → **⋮ → Buat Akun Login** → Super Admin, cakupan semua unit.
   - Admin tiap Kantah: peran **Admin Unit**, cakupan unitnya.
   - Pegawai: **Pengaturan → Akun Pengguna → Buat Akun Massal** → unduh Excel sandi sementara → bagikan. Sandi sementara wajib diganti saat masuk pertama.
6. **Atur atasan langsung** tiap pegawai (kolom `NIP_Atasan`, bisa lewat impor). Alur cuti: Pegawai → Atasan langsung → Admin kepegawaian unit.
7. **Uji satu alur cuti** sampai surat PDF terbit, lalu pindai QR-nya: halaman verifikasi harus menampilkan **Dokumen Asli**.

### Peran

| Peran | Hak |
|---|---|
| Super Admin (SA) | Semua unit, referensi & aturan, mutasi antarunit, WhatsApp, pemantauan kuota, audit |
| Admin Unit | Data pegawai, verifikasi cuti & dokumen, tenggat, akun pegawai di unitnya |
| Pimpinan | Dashboard, data, DUK & laporan unitnya (baca saja; data sensitif tetap tersamar) |
| Pegawai | Profil sendiri, ajukan cuti, unggah dokumen, usul perubahan data |
| Atasan (otomatis) | Pegawai yang menjadi `NIP_Atasan` pegawai lain dapat menyetujui cuti bawahannya |

---

## 5. Tahap D — Pasang di HP (PWA)

- **Android (Chrome)**: buka alamat situs → **⋮** → **Instal aplikasi** / **Tambahkan ke layar utama**.
- **iPhone (Safari)**: tombol **Bagikan** → **Tambahkan ke Layar Utama**.

Aplikasi terbuka layar penuh dengan ikon SIMPEG. Data tetap selalu diambil dari server (tidak disimpan offline).

---

## 6. Impor data dari aplikasi/spreadsheet lama & cutover

Ada dua jalur:

**a. Berkas Excel** (dari SAPK/MyASN/rekap manual): **Pengaturan → Impor Data**. Header dibaca berdasarkan **nama kolom**, dan nama kolom umum dikenali otomatis (mis. `Nama Lengkap`, `Pangkat/Gol`, `TMT Pangkat`, `No HP`). Unit kerja dan pangkat dicocokkan dari nama/kode.

**b. Spreadsheet aplikasi lama** (khusus Super Admin): **Pengaturan → Impor Data → Impor dari Spreadsheet Aplikasi Lama** → tempel URL/ID → **Baca Daftar Sheet** → pilih sheet & jenis → Uji Coba → Simpan. Spreadsheet lama **hanya dibaca**, tidak pernah diubah, dan harus bisa dibuka oleh akun pemilik aplikasi.

Sifat impor:
- **Dry-run dulu**: hasil uji menampilkan jumlah ditambah / diperbarui / dilewati / bermasalah tanpa menulis apa pun.
- **Aman diulang**: kunci = NIP (18 digit, disimpan sebagai teks). Impor dua kali tidak menggandakan data.
- Centang **Perbarui data yang sudah ada** hanya bila data sumber lebih baru.
- Maks. 3.000 baris per sheet per kali impor.
- Setelah impor nyata, CRM kontak disinkron dan tenggat dipindai ulang otomatis.

**Cutover (pindah dari cara lama):**
1. Impor semua data → periksa beberapa pegawai acak dan DUK.
2. Uji dengan 1–2 unit selama beberapa hari.
3. Tepat sebelum dipakai penuh: **impor sekali lagi** (menangkap perubahan terakhir).
4. Umumkan alamat aplikasi + bagikan sandi sementara.

---

## 7. Notifikasi WhatsApp (Fonnte) & Email

1. Daftar di https://fonnte.com → **Device** → tambah perangkat → pindai QR dengan nomor WhatsApp kantor → salin **Token**.
2. Aplikasi: **WhatsApp & Notifikasi → Konfigurasi** → tempel token → **Cek Perangkat** (status *connect*) → **Kirim Tes WA**.
3. Nyalakan saklar WhatsApp dan/atau Email, atur **matriks kejadian** (cuti diajukan/diverifikasi/diputuskan, pengingat tenggat, ringkasan tenggat, dokumen diverifikasi, akun dibuat, usulan diputuskan), lalu **Simpan Konfigurasi**.

Catatan:
- Pengiriman lewat **antrean**: tombol di aplikasi tetap instan, pesan terkirim dalam ±1 menit oleh trigger `tickMenit`.
- **Blast WA** per batch 10/20/50 dengan jeda (boleh acak `3-8` detik). Kontak *opt-out* tidak pernah masuk blast. Tips anti-blokir: mulai batch 10, jeda ≥5 detik, hindari tautan yang sama ke ratusan orang dalam 1 jam.
- **Deteksi nomor WA** memakai fitur validasi Fonnte (tergantung paket).
- **CRM Kontak** disinkron otomatis dari data pegawai tiap 30 menit; perubahan nama/email/HP di CRM ditulis balik ke data pegawai.
- Gmail biasa hanya ±100 email/hari; email dipakai untuk ringkasan dan kejadian penting. Sisa kuota tampil di Konfigurasi.
- Notifikasi di dalam aplikasi (lonceng) selalu aktif.

---

## 8. Rahasia & keamanan

| Disimpan di Script Properties (otomatis) | Diisi lewat aplikasi (Super Admin) |
|---|---|
| `SESSION_SECRET`, `VERIFIKASI_SECRET`, `PEPPER_SANDI`, `EMERGENCY_USER/SALT/PASS_HASH`, ID spreadsheet & folder | `FONNTE_TOKEN` (ditampilkan tersamar) |

- Rahasia **tidak pernah** ada di kode, Sheets, frontend, log, atau panduan.
- **Jangan menghapus atau mengubah `PEPPER_SANDI`**: semua sandi pengguna jadi tidak berlaku.
- Kata sandi disimpan sebagai hash + salt. Salah sandi 5× → akun terkunci 15 menit.
- Sesi berlaku 10 jam. **Keluar** mencabut token; ganti sandi mencabut semua sesi pengguna itu.
- Keluarkan semua pengguna sekaligus: jalankan `rotasiSecretSesi` di editor.
- Data sensitif (NIK, gaji pokok, alamat, HP) tersamar untuk peran yang tidak berhak.
- Setiap perubahan data dicatat di **Log Audit** (tanpa nilai rahasia).
- Jangan bagikan spreadsheet database dan jangan menambah editor proyek Apps Script sembarangan (editor bisa melihat Script Properties).
- Dokumen di Drive tidak dibagikan publik; unduhan selalu lewat aplikasi dengan cek hak akses.
- Perlindungan data pribadi (UU 27/2022 tentang PDP): batasi Super Admin, tinjau Log Audit berkala.

---

## 9. Performa, kuota, dan pemanas server

Aplikasi dirancang agar perpindahan menu dan data terasa instan:
- **Cache lokal** (tampil dulu dari browser, lalu diperbarui diam-diam), **cache server berversi** (hanya bagian yang berubah yang dibaca ulang), **gabung permintaan** (beberapa permintaan sekaligus jadi 1 eksekusi), **UI optimistis** pada persetujuan.
- Uji simulator dengan 2.200 pegawai: setelah cache hangat, buka daftar pegawai + dashboard + DUK membaca **0 sel** dari Sheets.
- Trigger `tickMenit` menjaga cache hangat dan mengirim antrean. Pemakaian ±10–20 menit trigger/hari dari jatah ±90 menit/hari akun Gmail biasa.
- Hemat kuota: jalankan `matikanKeepWarm` (antrean notifikasi tetap jalan); nyalakan lagi dengan `nyalakanKeepWarm`.
- Pantau di **Pengaturan → Pemantauan Kuota** (sisa email, ukuran Drive, status trigger, antrean) atau jalankan `cekPerforma` di editor. Di browser, ketik `Perf.table()` di Console (F12) untuk melihat waktu tiap permintaan.
- Bila spreadsheet diedit langsung (bukan lewat aplikasi), tekan **Segarkan Cache Server** di Pemantauan Kuota.
- Cadangan spreadsheet otomatis tiap Minggu ke folder BACKUP (16 terakhir disimpan).

---

## 10. Cara memperbarui versi

**Backend**: salin kode baru → tempel ke berkas yang sama → Simpan → **Deploy → Kelola deployment → ✏️ → Versi: Versi baru → Deploy**. URL `/exec` tetap sama. (Jangan pilih *Deployment baru* — URL akan berubah.)

**Frontend**: timpa berkas di folder `simpeg-sulsel` (kecuali `js/config.js` yang sudah berisi URL Anda) → di PowerShell folder itu:

```bash
git add .
git commit -m "Update ke vX.Y.Z"
git push
```

Tunggu 1–2 menit, lalu **Ctrl+Shift+R**. Di HP, tutup aplikasi sepenuhnya lalu buka lagi.

---

## 11. Rollback

1. Backend: **Deploy → Kelola deployment → ✏️ → Versi** pilih versi lama → Deploy. (Trigger menjalankan kode *tersimpan*, jadi tempel juga kode lama bila perlu.)
2. Frontend: `git revert HEAD` lalu `git push`.
3. Data tidak terpengaruh. Bila data rusak, salin sheet dari berkas cadangan di folder BACKUP.

---

## 12. Nilai aturan yang wajib diverifikasi

Nilai awal adalah **contoh** dan harus diperiksa Bagian Kepegawaian sebelum dipakai:

| Pengaturan | Nilai awal | Tempat ubah |
|---|---|---|
| Cuti tahunan | 12 hari kerja; sisa N-1 & N-2 maks. 6 hari/tahun | Jenis Cuti, Aturan & Umum |
| Cuti besar | 90 hari, syarat masa kerja 5 tahun | Jenis Cuti |
| Cuti melahirkan / alasan penting | 90 / 30 hari | Jenis Cuti |
| Cuti bersama mengurangi cuti tahunan | TIDAK | Aturan & Umum |
| Interval KGB | 2 tahun, pengingat 3/2/1 bulan sebelumnya | Aturan & Umum |
| Kenaikan pangkat | periode Feb/Apr/Jun/Agu/Okt/Des, masa 4 tahun, pengingat 6/3 bulan | Aturan & Umum |
| BUP | per jabatan (58/60/65 contoh), pengingat 12/6/3 bulan | Pangkat & Jabatan |
| Hari libur | hanya libur tanggal tetap 2026–2027 | **Wajib** tambah libur nasional bertanggal bergeser & cuti bersama sesuai SKB tiap tahun |
| Format nomor surat cuti | `{seq}/Cuti-{unit}/{romawi}/{tahun}` | Aturan & Umum |
| Batas ukuran unggah dokumen | 2 MB (PDF/JPG/PNG) | Aturan & Umum |

---

## 13. Jika ada masalah

| Gejala | Penyebab & perbaikan |
|---|---|
| "Konfigurasi belum lengkap" | `js/config.js` masih contoh. Isi URL `/exec`, lalu `git add .` → `git commit` → `git push`. |
| Situs GitHub Pages **404** | Folder yang di-push salah (di repo tidak terlihat `index.html` di paling atas). Push ulang dari folder `simpeg-sulsel` dengan `git push -u origin main --force`. |
| Tampilan tanpa warna, Console 404 css/js | Struktur folder rusak (upload lewat web GitHub). Push ulang lewat git. |
| "Server membalas tidak valid" | URL bukan `/exec`, atau akses deployment bukan **Siapa saja**. |
| Error "…is not defined" saat Jalankan | Ada berkas belum ditempel/disimpan. Cek ke-15 berkas. |
| "Akses darurat dikunci sementara" | 5× salah. Tunggu 15 menit atau jalankan `resetAksesDarurat`. |
| Surat cuti tidak terbit | Template di folder TEMPLATE terhapus → jalankan `setupAppEnvironment` lagi (template dibuat ulang). |
| WA tidak terkirim | Token, Cek Perangkat (*connect*), saklar, matriks, dan trigger `tickMenit` (jalankan `pasangTrigger`). Lihat tab Antrean & Riwayat. |
| Data edit langsung di Sheets tidak muncul | **Pemantauan Kuota → Segarkan Cache Server**. |
| Pegawai lupa sandi | Admin unit: **Akun Pengguna → ⋯ → Atur ulang sandi**. |
| `git push` ditolak "Password authentication…" | Pakai Personal Access Token. |
| Tampilan versi lama | Ctrl+Shift+R, atau tutup penuh aplikasi di HP. |

---

## 14. Batasan yang perlu diketahui

- Diuji pada simulator Google Apps Script + browser Chromium (125 uji backend, uji alur end-to-end laptop & HP lulus), **belum** di akun Google sungguhan. Lakukan uji alur cuti di langkah C7 sebelum dipakai luas.
- Kuota akun Gmail biasa: email ±100/hari, Drive 15 GB, trigger ±90 menit/hari, eksekusi maks. 6 menit.
- WhatsApp bergantung pada perangkat Fonnte tetap tersambung; balasan WA masuk tidak tercatat.
- QR pada surat dibuat lewat layanan quickchart.io; bila gagal, surat tetap terbit dengan kode verifikasi tertulis.
- Integrasi MyASN/SAPK bersifat **pelengkap** (impor Excel), bukan sinkron otomatis.
- Sesi lama tidak ikut pindah bila `SESSION_SECRET` dirotasi; pengguna cukup masuk ulang.
