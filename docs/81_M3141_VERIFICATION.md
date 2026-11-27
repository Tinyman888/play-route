# M3.1.4.1 · Verifikasi

## Hasil pengujian

| Pemeriksaan | Hasil |
|---|---|
| Baseline M3.1.4 | 75 uji logika dan 68 uji Chrome lulus |
| M3.1.4.1 | 79 uji logika dan 74 uji Chrome lulus. Bertambah 4 uji logika dan 6 uji Chrome. Total 153, gagal 0, dilewati 0. |
| Pemeriksaan TypeScript dan build | Lulus. Bundler memberi peringatan dependensi Motion for React tentang direktif modul `use client`. |
| Motion for React | `motion` dan `framer-motion` terpasang pada versi 14.14.0, lisensi MIT. Transisi editor dan pulse CSS/SVG diuji di build produksi. |
| Lint | Pemeriksaan kode memakai TypeScript. Repo belum memiliki perintah lint terpisah. |
| Pindah versi | 7 skenario lulus dari M1.4 sampai M3.1.4. Ekspor tetap identik, rekaman IndexedDB asli tetap utuh, ID serta posisi perangkat tetap sama. Reduced Motion, tema, dan preferensi lokal yang ada terbawa sesuai sumbernya. |
| Tampilan | 83 lebar saat resize melalui pointer. Pengujian model tambahan memakai 401 sampel per kombinasi perangkat dan mode. |
| Workshop | 10 perangkat, 8 kabel, 7 rute normal dan 1 latihan kabel terhalang. Alur kamera ke ATEM dan Undo juga diverifikasi dari launcher produksi. |

## Rute

| Contoh | Kabel terpisah lama → baru | Panjang garis saling menimpa | Jarak minimum |
|---|---:|---:|---:|
| Pasangan independen | 2 → 2 | 0 | 112,5 unit kanvas |
| Kumpulan kabel switcher | 8 → 8 | 0 | 10 unit kanvas |
| Professional Routing Workshop | 31 → 31 | 0 | 10 unit kanvas |
| Jalan keluar sengaja dihalangi | 1 terhalang → 1 terhalang | 0 | — |

Semua contoh menghasilkan nol tabrakan dengan perangkat dan nol kesalahan titik port untuk rute yang berhasil. Workshop 31 kabel memiliki 26 persilangan, dan perpindahan perangkat pada pengujian ini mempertahankan rute 30 kabel. Pengukuran mengecualikan segmen keluar bersama pada port fisik.

## Performa sebelum dan sesudah

Produksi lokal, Chrome 158 headless, data gabungan yang sama, empat ukuran hingga 200 perangkat dan 400 kabel. Angka frame menggunakan milidetik dan menghitung jeda antar-frame di perangkat pengujian.

| 200 perangkat / 400 kabel | M3.1.4 | M3.1.4.1 |
|---|---:|---:|
| Hitung rute awal | 13,4 ms | 14,3 ms |
| Hitung ulang 4 rute | 5,6 ms | 6,5 ms |
| Frame satu kabel terpilih, p95 / maksimum | 20,9 / 26,5 ms | 20,8 / 20,9 ms |
| Frame resize, p95 | 13,8 ms | 7,0 ms |
| Frame drag, p95 uji awal | 27,7 ms | 69,5 ms |
| Frame drag, median p95 dari 8 pengulangan | 27,8 ms | 27,8 ms |
| Frame drag terlama dari 8 pengulangan | 90,3 ms | 97,2 ms |
| Frame setelah 50 upaya multiseleksi, p95 uji awal | 27,9 ms | 27,9 ms |
| Frame 50 kabel terpilih, median p95 dari 8 pengulangan | 27,9 ms | 7,1 ms |
| Respons pilih satu kabel | 284,4 ms | 267,0 ms |
| Tugas panjang selama rangkaian, jumlah / maksimum | 77 / 667 ms | 87 / 605 ms |
| Heap setelah GC | 33,1 MiB | 33,0 MiB |

Satu kabel utama menjalankan pulse di tiap uji multiseleksi. Memisahkan lapisan SVG pulse dari gambar kabel statis mengurangi beban gambar ulang. Kandidat sebelum pemisahan memberi median p95 48,6 ms pada 50 kabel terpilih. Build akhir mencapai 7,1 ms. Jeda pada diagram padat masih terlihat saat drag dan tindakan berat lain. Benchmark build akhir berjalan sebelum pengujian Chrome regresi. Lapisan pulse diperiksa terhadap ukuran kanvas dan terlihat bergerak pada rekaman. Sampel terarah pada workshop kecil memberi p50 6,9 ms dan p95 7,0 ms untuk ketiga gaya pada kabel normal maupun terhalang. Pengukuran enam kali pergantian mode node memberi median 44,61 → 37,16 ms, dengan maksimum 65,98 → 57,66 ms. Hasil headless ini bergantung pada mesin dan beban pengujian.

Data mentah dalam folder `evidence` mencakup `baseline-performance.json`, `release-performance.json`, `drag-repeat.json`, `selection-repeat.json`, `spectrum-performance.json`, `routing-quality.json`, dan laporan pengujian serta migrasi.
