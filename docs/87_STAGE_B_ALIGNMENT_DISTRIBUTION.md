# Advanced Multi-Node Editing · Stage B

**PASS** untuk verifikasi engineering di `98669c4`. UAT owner lulus 16/16: alignment 6/6, distribusi 4/4, UX dan integritas graph 6/6. Masukan tambahan nihil. Baseline `advanced-multi-node-stage-a-stable` di `5bec9d0` sudah terverifikasi pada main, branch Stage A, dan tag GitHub.

Toolbar seleksi dan menu konteks menyediakan Align Left, Horizontal Center, Right, Top, Vertical Middle, Bottom, serta distribusi horizontal dan vertikal. Alignment memakai batas kolektif kartu yang dirender. Distribusi mengikuti urutan posisi, mempertahankan batas luar, dan meratakan celah antartepi.

Alignment membutuhkan dua perangkat. Distribusi membutuhkan tiga. Tombol menampilkan alasan saat posisi sudah tepat, ruang tidak cukup, atau layout akan membuat atau memperbesar overlap. Operasi memakai presisi penyimpanan tanpa snap kisi. Undo/Redo mencakup satu operasi utuh. Seleksi, konfigurasi perangkat, identitas kabel dan kedua endpoint dipertahankan.

90 uji logika, 83 uji Chrome, TypeScript, dan build produksi lulus. Cakupan meliputi ukuran berbeda, semua perintah, ruang sempit, kontrol konteks, zoom, seleksi, koneksi dan Undo/Redo.

Pada fixture 200 perangkat dan 400 kabel, Align Top pada 10 node mencatat median klik hingga revisi 296,4 ms dan p95 381,9 ms dari delapan sampel setelah warmup. Angka mencakup overhead Playwright. Router menghitung ulang paling banyak 20 rute dalam maksimum 2,7 ms. Seluruh 400 kabel mempertahankan identitas dan status routed.

## Fokus UAT

1. Pilih dua perangkat dengan ukuran berbeda dan coba keenam alignment. Ulangi setelah zoom dan pan.
2. Distribusikan tiga perangkat atau lebih pada kedua sumbu. Cek celah antartepi dan batas luar. Coba susunan dengan ruang kurang dan perangkat lain yang menghalangi.
3. Atur perangkat yang berkabel, periksa endpoint dan seleksi, lalu Undo dan Redo. Coba marquee dan clipboard dari Stage A pada salinan proyek.
