# Advanced Multi-Node Editing · Stage C

**PASS WITH NOTES.** UAT Stage C 29/29 PASS, kumulatif 201/201 PASS. Masukan tambahan nihil. Implementasi teruji di `4e62457`, berangkat dari Stage B stabil `152bdc8` dengan 172/172 UAT owner.

Group dibuat dari minimal dua perangkat melalui toolbar atau menu konteks. Header menampilkan nama dan jumlah anggota. Menu header membuka editor nama, anggota, dan pemilih warna. Drag header menggeser semua anggota dalam satu transaksi. Gerak dan edit node individu tetap tersedia.

Duplicate Group menyalin atribut dan kabel internal yang valid dengan ID baru. Kabel eksternal tetap di graph asal. Ungroup dan Delete Group menghapus metadata. Delete Group Members membuka konfirmasi lama yang mencantumkan kabel terdampak. Jika penghapusan menyisakan kurang dari dua anggota, group dibubarkan dalam transaksi yang sama. Undo/Redo mengembalikan operasi utuh.

Group adalah metadata halaman opsional equipmentGroups pada v4. Field groups dari fixture lama tetap diabaikan seperti sebelumnya. Router tetap menerima perangkat dan kabel. Impor menolak ID group ganda, referensi yatim, dan keanggotaan ganda. Proyek v1–v4, buka ulang data IndexedDB lama, round-trip JSON group, dan persistent reload di Chrome lulus.

93 uji logika, 84 uji Chrome, TypeScript, dan build lulus. Benchmark Chrome memakai satu warmup dan delapan drag 20 interval pada 10 anggota di diagram 200/400. Median p95 69,4 ms dan maksimum 90,3 ms. Semua 400 kabel tetap routed dan memiliki ID yang sama, dengan 20 rute dihitung ulang. Jeda pada diagram padat masih bisa terasa. Benchmark dijalankan sebelum penamaan field metadata diperbaiki untuk kompatibilitas impor. Regresi penuh dilakukan pada build akhir.

## Fokus UAT

1. Buat group, ganti nama dan warna, tambah lalu keluarkan anggota. Geser satu node dan periksa batas.
2. Drag header, duplicate group berkabel, lalu bandingkan koneksi internal dan eksternal. Undo/Redo tiap operasi.
3. Bandingkan Ungroup, Delete Group, dan Delete Group Members. Coba Cancel, simpan, buka ulang, dan ekspor/impor salinan.

Bukti visual tersedia sebagai `Play-Route-Stage-C-Equipment-Group.png`.
