# M1.4 · Uji dan kinerja

## Hasil fungsional

- Baseline M1.3 lulus 29 uji logika dan 21 uji browser sebelum kode M1.4 diubah. Cadangan M1.3 lolos pemeriksaan ZIP. Semua 69 berkas canonical yang dibandingkan sama dengan isi arsip. Direktori pengembangan lama memiliki perbedaan README tersendiri dan tidak dijadikan sumber M1.4.
- Build produksi dan pemeriksaan tipe lulus. **64 uji lulus** dengan 37 uji logika dan 27 uji browser. Suite M1.4 mencakup riwayat Undo/Redo, enam model Full I/O, router kustom 80 port, alur DeckLink KEY/FILL/BG LOOP/BACKUP, catatan teks biasa, relasi langsung, penyambungan ulang, warna, ekspor, browser reload dan profil browser yang ditutup dan dibuka kembali. Detail hasil ada pada JSON unit dan browser.
- Uji pergantian server pada origin yang sama menyimpan proyek M1.3 sungguhan. M1.4 mempertahankan 11 perangkat, 10 kabel, ID, posisi, viewport, alias, profil My Equipment dan tema terang. Uji mencatat nol origin eksternal.
- Uji sebelumnya tetap berjalan. Locator lama untuk DESTINATION dan pemilih port kini dibatasi ke panel asli agar judul tabel baru tidak mencocokkannya. Uji paginasi lama diganti dengan hitungan Full total sesuai instruksi. Uji pulsa membandingkan jalur SVG dengan lintasan transform dan juga mengukur posisi pulsa pada seperempat durasi.
- Visual diverifikasi pada Chrome desktop Light dan Dark serta viewport 390 px. Suite lama juga menguji 768 px dan alur touch. Cakupan dalam [traceability](../data/m1-4-traceability.json) dan [checklist penilaian](47_M1_4_OWNER_ACCEPTANCE.md).

[Bukti JSON dan log](../app/evidence/m1-4/)

## Perbandingan kinerja

Windows 11 Pro 10.0.26300, Ryzen 7 5700X, RAM 16 GiB, Chrome 158.0.8127.88 headless, 1440×900. Tabel memakai input dan layout diagram yang sama pada dua build rilis. Pan, zoom, drag dan pulsa mengukur persentil 95 interval dari 20 sampel frame terkontrol per aksi. Impor mencakup decode, render dan pengamatan oleh Playwright. Heap JavaScript adalah perkiraan dari Chrome. Nilai satu lintasan uji dapat dipengaruhi penjadwalan sistem. Tidak ada klaim 60 FPS untuk semua skenario.

| Perangkat / kabel | Impor M1.3 → M1.4 | Pan p95 | Zoom p95 | Drag p95 | Pulsa p95 |
|---|---:|---:|---:|---:|---:|
| 10 / 10 | 238,4 → 158,1 ms | 7,0 → 13,9 ms | 7,0 → 7,0 ms | 7,0 → 13,8 ms | 7,0 → 7,0 ms |
| 50 / 100 | 219,1 → 341,6 ms | 7,0 → 13,9 ms | 7,0 → 7,0 ms | 13,9 → 20,9 ms | 7,1 → 13,8 ms |
| 100 / 200 | 306,7 → 624,1 ms | 7,2 → 20,9 ms | 7,1 → 7,0 ms | 27,8 → 41,7 ms | 13,9 → 27,8 ms |
| 200 / 400 | 551,0 → 1.070,1 ms | 13,8 → 27,8 ms | 7,0 → 7,0 ms | 47,3 → 48,5 ms | 27,9 → 48,6 ms |

Pada 200 perangkat, median pan, zoom, drag dan pulsa sama-sama sekitar 7 ms. Uji tambahan dengan mesin animasi final mencatat pulsa p95 13,9 ms. Kedua pengukuran menunjukkan ekor waktu frame bervariasi. Reduced mencatat p95 7,0 ms. Heap pada pengukuran rilis 18,4 → 32,7 MiB. Seleksi kabel pada diagram terbesar 271,7 → 358,2 ms. Penambahan perangkat hingga status tersimpan dan pencarian termasuk di JSON.

Pada fixture hardware lama yang sama, mengganti mode Full pada ATEM 2 M/E membutuhkan 60,4 → 79,7 ms. M1.3 menggambar 17 anchor pada tampilan tersebut dan M1.4 menggambar semua 42. Edit Signal Label hingga status tersimpan tercatat 165,1 ms. Preview Device Builder dengan 80 port tercatat 25,7 → 46,5 ms. Sambungan HDMI hingga tersimpan tercatat 109,0 → 93,6 ms. Fixture hardware ini memiliki ATEM, Videohub 40x40, workstation multi-DeckLink, dan perangkat pendukung.

Kinerja pan, impor dan beberapa ujung sampel animasi dan drag masih menjadi catatan. Rilis memakai memo per node/kabel, geometri kedatangan yang hanya berubah untuk kabel terkait saat drag, dan transform untuk pulsa. Keterbatasan tetap tampak pada diagram padat yang sengaja ditampilkan sekaligus.

## Reproduksi

Jalankan `npm ci`, `npm test`, dan `npm run build` dari app. Atur `PLAY_ROUTE_TEST_URL` ke preview dan jalankan `npm run test:e2e`. Gunakan `scripts/benchmark-m14.mjs` pada setiap build terpisah dengan `PLAY_ROUTE_BENCH_RELEASE`, `PLAY_ROUTE_TEST_URL`, `PLAY_ROUTE_BENCH_OUT` dan `PLAY_ROUTE_HARDWARE_FIXTURE` yang menunjuk fixture M1.3 yang sama. Gunakan `verify-local-upgrade.mjs` dengan skrip server M1.3, M1.4, file tujuan JSON, lalu argumen `m14`.

