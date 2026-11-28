# Checklist pemilik · M3.1.4 dan M3.1.4.1

Pemilik telah menyatakan Delta UAT M3.1.4–M3.1.4.1 **26/26 PASS** tanpa masukan tambahan. Master UAT sebelumnya tetap **61/61 PASS**. Daftar di bawah menjadi panduan reproduksi. [Hasil resmi per kategori](../AUDIT_STATE.json)

| No. | Coba di aplikasi | Yang perlu terlihat |
|---|---|---|
| 1 | **Interaction Refinement**. Ubah IN/OUT DeckLink, lalu ganti Full, Connected, dan Compact. | Kabel tetap menempel ke portnya. Perubahan yang berdampak pada kabel meminta konfirmasi. |
| 2 | **Edit identity**. Mulai seleksi teks di dalam kolom, lepas pointer di luar dialog, ubah nama dan tekan Esc. | Seleksi menjaga dialog terbuka. Pembuangan perubahan meminta persetujuan. |
| 3 | Seret ATEM dari **Equipment Library**. Ulangi lalu tekan Esc. | Pratinjau mengikuti pointer. Header ditempatkan di titik lepas dan tindakan batal tidak menambah perangkat. |
| 4 | Lebarkan dan sempitkan workstation, pilih font Large, lalu **Reset Size**. | Nama panjang membungkus dalam kolom. Ukuran otomatis kembali saat direset. |
| 5 | **Professional Routing Workshop**. Lihat kabel sejajar, kemudian geser **Reference shelf**. | Setiap rute bisa ditelusuri. Kabel terhalang tampil putus-putus dan dijelaskan di Inspector. |
| 6 | Sambungkan spare HDMI dengan drag dari kedua arah, lalu **Undo**. Coba Esc dan port yang sudah terisi. | Satu kabel keluar-ke-masuk, Undo mengembalikan kondisi awal, dan sambungan lama aman saat batal. |
| 7 | Telusuri Observer, DIN–BNC, dan fiber. Coba **Locate Source**, **Locate Destination**, dan **Fit Connection**. | Arah sambungan, port, segmen adaptor dan persilangan dapat dikenali. |
| 8 | Di CG EN, pilih kabel DeckLink lalu seret resize pelan dari sempit ke lebar. Coba ketiga mode tampilan, font besar dan tema terang. | Judul, kode perangkat, grip, label channel dan tombol arah memiliki ruang. Garis header sejajar dengan isi. |
| 9 | **Camera, Audio & Spectrum Workshop**. Pilih jalur biasa, lalu kabel **BLOCKED ROUTE EXERCISE**. | Pulse mengikuti belokan dan garis yang sama. Jalur terhalang tetap putus-putus, dengan keterangannya. |
| 10 | **Settings → Motion & Visual Effects → Pulse style**. Coba Spectrum, Original, dan Aurora, serta Reduced dan jeda animasi. | Warna dasar dan status kabel tetap terlihat. Reduced dan jeda mematikan pulse. |
| 11 | Pilih **Audio to SDI 4K** dan ubah Balanced Analog ke AES/EBU Digital. Tinjau dampaknya, lalu konfirmasi dan Undo. | Empat jack fisik sama. Sambungan terdampak terdaftar sebelum dilepas. Undo mengembalikan konfigurasi dan kabel. |
| 12 | Sambungkan SDI kamera ke ATEM. Uji output ATEM ke SDI Return kamera. | Kedua arah memakai port yang sesuai dan muncul sebagai sambungan terpisah. |
| 13 | Tambah Television, tentukan jumlah HDMI, lalu coba HDMI langsung dan jalur SDI melalui converter. | Jumlah port sesuai konfigurasi dan converter disarankan untuk SDI. |
| 14 | Buka cadangan ZIP di folder uji dan jalankan preview. | Workshop, Library dan Spectrum tersedia. Buat satu kabel yang kompatibel dan coba Undo. |
