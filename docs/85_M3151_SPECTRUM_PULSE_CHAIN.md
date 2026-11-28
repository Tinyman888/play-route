# M3.1.5.1 · Spectrum Pulse Chain

**PASS** untuk verifikasi engineering pada `c97998e`. Persetujuan visual Spectrum menunggu review owner.

Spectrum menampilkan rangkaian pulsa berjarak seragam di jalur kabel sumber ke tujuan. Jumlah pulsa mengikuti panjang rute. Lima warna, satu inti terang, dan satu glow transparan memakai fase CSS yang sama. Kecepatan Cinematic tetap 480 px/s. Overlay hanya aktif pada kabel utama. Warna dasar kabel, indikator konflik, serta gaya Original dan Aurora dipertahankan.

Sembilan uji Chrome pada suite motion, routing, dan warna kabel lulus. Cakupan meliputi jalur pendek dan panjang, tikungan, arah, jarak pulsa, solid dan putus-putus, Reduced Motion, serta pembersihan saat seleksi dilepas. TypeScript dan build produksi lulus.

| Spectrum pada Chrome | M3.1.5 p95 | M3.1.5.1 p95 |
|---|---:|---:|
| Rute solid | 7,0 ms | 7,0 ms |
| Rute terhalang | 7,0 ms | 7,1 ms |

Benchmark memakai satu warmup dan 144 interval frame per rute per build. Keduanya mengaktifkan satu kabel Spectrum. Benchmark sprint M3.1.5 tetap menjadi rujukan untuk interaksi diagram padat.

Rekaman `Play-Route-M3.1.5.1-Spectrum-Pulse-Chain.mp4` berdurasi 9,24 detik. Isinya satu rute solid bertikungan, satu rute terhalang dengan indikator konflik, lalu pelepasan seleksi. Dekode H.264 1600 × 960 lulus.

## Delta UAT M3.1.5

| Kelompok | Diterima |
|---|---:|
| Performance | 5/5 |
| Functional Regression | 5/5 |
| Visual & Data Integrity | 4/5 |
| **Total** | **14/15** |

Review owner berfokus pada tampilan Spectrum saat rangkaian bergerak di rute solid dan putus-putus.
