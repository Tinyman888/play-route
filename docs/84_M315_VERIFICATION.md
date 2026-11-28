# M3.1.5 · Performa dan reliabilitas

**PASS WITH NOTES.** Siap untuk review owner. Implementasi teruji pada `6a2ab02` di `feat/m315-performance-reliability`. Branch dimulai dari handoff `7a619e0`, dengan kode aplikasi yang identik dengan checkpoint `fd1d318`.

## Profil dan perubahan

- Pada tiga drag profil, Chrome menghitung ulang style seluruh canvas enam kali, sekitar 19.405 elemen per kejadian. Total `UpdateLayoutTree` turun 630,5 → 36,7 ms setelah kursor dipindahkan ke overlay gesture. Waktu dalam `FunctionCall` turun 168,6 → 113,5 ms saat React mulai memakai ulang elemen kartu dan kabel yang stabil. Menghapus promosi layer paksa pada kartu drag menurunkan p95 kandidat terarah 34,7 → 20,9 ms. Komposisi layer tetap menjadi biaya terbesar pada trace itu.
- Pembukaan port selector sempat memicu proyeksi ulang seluruh canvas. Setelah pemisahan status dialog dan scan koneksi drag, event klik dalam trace turun 419 → 221 ms. Chrome masih menghitung ulang style ketika dialog modal native aktif. Validasi kompatibilitas kini mengikuti baris yang tampil, mulai dari 48 baris, dan pencarian tetap mencakup seluruh port fisik.
- State animasi masuk dilepas setelah animasi selesai. Reduced Motion membersihkan state animasi masuk dan keluar yang masih berjalan. Regresi baru memeriksa kedua jalur.

## Produksi Chrome headless, 200 perangkat dan 400 kabel

| Pemeriksaan | M3.1.4.1 | M3.1.5 |
|---|---:|---:|
| Drag berpasangan, median dari 8 p95 | 27,8 ms | 27,8 ms |
| Frame drag maksimum pada pengukuran berpasangan | 90,3 ms | 34,7 ms |
| Frame drag di atas 25 ms / di atas 50 ms, dari 160 frame per build | 18 / 8 | 14 / 0 |
| Drag p95 pada satu rangkaian gabungan editor | 62,5 ms | 69,5 ms |
| Resize / pan / zoom p95 pada rangkaian gabungan | 13,9 / 13,9 / 13,8 ms | 7,1 / 20,8 / 7,0 ms |
| Pilih satu kabel pada rangkaian gabungan | 271,1 ms | 220,3 ms |
| Port selector, klik hingga frame dialog p95 | 521,9 ms | 387,5 ms |
| Port selector, waktu total Playwright p95 | 979,8 ms | 803,3 ms |
| Pencarian port / konfirmasi reconnect, Playwright p95 | 313,8 / 828,1 ms | 340,1 / 758,6 ms |
| Heap JavaScript setelah GC pada rangkaian editor | 33,1 MiB | 33,1 MiB |

Uji drag berpasangan memakai satu warmup per build dan 20 interval frame per pengulangan. Picker memakai fixture terpisah dengan delapan percobaan. Klik hingga frame dialog dihitung di browser sampai callback frame kedua saat dialog terbuka. Kedua target aspiratif masih terbuka. Pencarian port dan drag dalam rangkaian gabungan menunjukkan variasi. Profil awal dicatat dari ringkasan trace. Playwright sempat membersihkan folder bukti sementara, sehingga bukti final disimpan terpisah dari direktori output pengujian.

## Routing dan regresi

- Empat fixture memverifikasi 2, 8, dan 31 rute layak dengan overlap independen, tabrakan node, dan kesalahan titik port masing-masing nol. Fixture yang sengaja terhalang tetap terhalang. Fixture utama merutekan semua 400 kabel dan menghitung ulang empat kabel setelah satu resize. Perhitungan ulang terukur 7,0 → 8,0 ms pada rangkaian gabungan.
- 79 uji logika dan 75 uji Chrome lulus. 0 gagal dan 0 dilewati. TypeScript dan build produksi lulus. Peringatan bundler Motion `use client` masih muncul. Regresi mencakup penyimpanan, undo, redo, dan buka ulang data uji. Skema dan origin kerja tetap, sehingga tujuh migrasi yang telah lulus pada M3.1.4.1 tidak diulang.
- 113 UAT dari rilis sebelumnya tetap tercatat. Owner UAT M3.1.5 menunggu review.

## Eksplorasi di atas fixture utama

| Perangkat / kabel | Rute | Drag p95 / maksimum | Resize p95 | Selector klik–frame p95 | Heap setelah GC |
|---|---:|---:|---:|---:|---:|
| 300 / 600 | 600 | 145,8 / 173,8 ms | 7 ms | 538,5 ms | 45 MiB |
| 500 / 1000 | 1000 | 195,8 / 201,5 ms | 7,1 ms | 1293,8 ms | 68,8 MiB |

Pengukuran eksplorasi memakai kandidat setelah regresi utama lulus. Angka drag berasal dari satu rangkaian per ukuran. Latensi pada diagram yang lebih besar masih dapat terasa.

## Fokus UAT

1. Gunakan salinan proyek padat. Drag dan resize node berkabel pada beberapa zoom. Periksa kabel sementara, port tetap menempel, rute final dan Undo.
2. Buka Change Source atau Change Destination. Cari port di luar daftar pertama, periksa status fisik dan okupansi, lalu coba Cancel dan satu perubahan valid.
3. Uji Spectrum dan Reduced Motion saat menambah serta menghapus perangkat. Simpan dan buka ulang salinan proyek, lalu periksa posisi, koneksi, dan identitas port.
