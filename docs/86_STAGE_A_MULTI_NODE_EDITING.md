# Advanced Multi-Node Editing · Stage A

**PASS WITH NOTES**, menunggu review owner. Commit teruji `23d84d4` berasal dari baseline `6eac903` dengan 128/128 persetujuan sebelumnya.

Shift-click atau Shift+Enter pada node mengubah keanggotaan. Marquee (`B`) dimulai di area kosong. Tahan Shift untuk menambah, atau gunakan Shift-drag dari Select. Space-drag, tombol tengah, Pan, dan zoom tetap tersedia. Canvas menampilkan outline, batas kolektif, dan jumlah perangkat. Drag memakai satu offset dengan node yang ditarik sebagai jangkar kisi 24 unit.

Ctrl+C menyalin perangkat terpilih. Ctrl+V memakai **Node Only**. Ctrl+Shift+V memakai **With Attributes**. Ctrl+D dan Alt-drag menggandakan dengan atribut. Menu kelompok juga menyediakan Duplicate Node Only. With Attributes memetakan ulang koneksi internal yang valid ke port hasil salin. Port Signal Label dan Port Note mengikuti kebijakan salin sebelumnya. Identitas port, komponen terpasang, perangkat, dan kabel baru terpisah dari aslinya.

Dialog penghapusan mencantumkan koneksi yang terdampak. Undo/Redo memulihkan seluruh transaksi. Escape membatalkan preview drag atau marquee; Cancel menjaga isi graph saat dialog penghapusan terbuka.

## Verifikasi

80 uji logika, 78 uji Chrome, TypeScript, dan build produksi lulus. Chrome mencakup seleksi aditif, zoom/pan, snap, pembatalan, mode clipboard, kabel internal/eksternal, Undo/Redo serta simpan dan buka ulang. Uji domain memeriksa ulang kartu terpasang dan pemetaan portnya.

Benchmark Chrome fixture 200/400 memakai tiga konteks berselang-seling, satu warmup, dan delapan pengulangan dengan 20 interval frame per pengulangan.

| Kasus drag | Median p95 | Frame terlama | Frame di atas 50 ms |
|---|---:|---:|---:|
| M3.1.5.1 | 20,9 ms | 62,7 ms | 2 |
| Stage A | 20,8 ms | 48,6 ms | 0 |
| Stage A collective | 27,8 ms | 104,2 ms | 8 |

Drop 10 node mempertahankan 400 ID kabel dan menghitung ulang 20 rute. Seluruhnya routed. Preview kolektif memperbarui kabel yang terhubung ke seleksi. Pemeriksaan rute lain yang terhalang posisi baru dilakukan saat drop. Pada fixture padat, jeda sesaat masih bisa terasa.

## Fokus UAT

1. Pilih perangkat dengan Shift-click dan marquee aditif. Zoom, pan, lalu drag untuk memeriksa jarak relatif dan snap.
2. Bandingkan Node Only, With Attributes, dan Alt-drag pada perangkat berkabel. Cek port dan koneksi yang disalin.
3. Cek daftar kabel pada dialog penghapusan. Coba Cancel, konfirmasi, Undo, dan Redo.

Bukti visual: `Play-Route-Stage-A-Collective-Drag.png`.
