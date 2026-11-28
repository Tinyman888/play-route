# Play Route M3.1.4.1 · Laporan pemilik

**Verdict teknis · PASS WITH NOTES.** Pemilik menyatakan Delta UAT M3.1.4–M3.1.4.1 **26/26 PASS** tanpa masukan tambahan. Hasil M3.1 **26/26 PASS** dan Master UAT M3.1.1–M3.1.3 **61/61 PASS** tetap tercatat. [Hasil resmi per kategori](../AUDIT_STATE.json)

## Membuka aplikasi

Buka **Buka Play Route.cmd** dari root proyek atau dari folder **Play Route** di ZIP yang sudah diekstrak. Di PC ini preview sudah tersedia di [127.0.0.1:4317](http://127.0.0.1:4317/). Refresh tab yang sudah terbuka. Pilih **Open Arena Signal Rehearsal → Camera, Audio & Spectrum Workshop** untuk contoh baru. Untuk CG EN gunakan diagram sendiri atau contoh **Interaction Refinement**.

## Tampilan node

Kode CG EN tertutup pegangan resize karena keduanya memakai ruang yang sama. Penekanan port sebelumnya juga memperbesar isi sel dan menggeser garis tabel. Kini header dan isi mengikuti ukuran kolom yang sama, pegangan memiliki ruang sendiri dan penekanan port memakai efek terang. Uji Chrome memeriksa 83 posisi saat node diseret. Tampilan sempit membungkus nama panjang. Ukuran minimum tetap berlaku agar kontrol muat. Tiga referensi CG EN pemilik dipakai untuk diagnosis. Rekaman hasil menggunakan diagram latihan yang dibuat untuk pengujian.

## Pulse kabel

Kabel putus-putus sebelumnya melewati jalur tampilan yang tidak menjalankan pulse. Sekarang pulse mengikuti garis yang terlihat, termasuk belokan dan kabel terhalang. **Spectrum** memakai jejak warna, **Original** memakai gaya sebelumnya dan **Aurora** memberi gradasi lebih lembut. Pilih gaya di **Settings → Motion & Visual Effects**. Spectrum menjadi gaya awal Cinematic. Warna dasar dan pola putus-putus tetap menunjukkan kondisi kabel. Preferensi Reduced Motion tetap didahulukan. Lapisan pulse terpisah agar geraknya tetap ringan saat banyak kabel dipilih.

## Perangkat

- **Blackmagic Design Mini Converter Audio to SDI 4K** memiliki 2 input SDI (utama dan alternatif), 1 output SDI, 4 input TRS balanced yang bisa beralih antara analog dan pasangan AES/EBU, 1 USB servis dan 1 masukan daya. Mendukung SD hingga 6G SDI. UHD60 berada di luar kemampuan model ini. Konfigurasi memakai jack yang sama dan meminta konfirmasi untuk kabel yang terdampak. Profil diverifikasi terhadap spesifikasi dan diagram resmi. [Spesifikasi](https://www.blackmagicdesign.com/products/miniconverters/techspecs/W-CONM-05) · [Manual](https://documents.blackmagicdesign.com/UserManuals/BlackmagicConvertersManual.pdf)
- **Blackmagic Design Studio Camera 4K Pro G2** memiliki 13 konektor. Di antaranya SDI dan HDMI keluar, SDI Program Return masuk, dua input XLR, input 3,5 mm dengan fungsi LTC, dua headset dua arah, dua USB-C, Ethernet 10 Gb dengan informasi daya Type 4 PoE, serta dua masukan daya, locking DC dan XLR-4 DC. Edisi awal laporan keliru mencatat tiga USB-C dan satu masukan DC. Koreksi ini mengikuti profil yang diterima saat UAT dan catatan inventaris proyek. Profil mencakup HD dan UHD hingga 2160p60. [Catatan inventaris](../data/equipment/m3141-broadcast-source-register.json) · [Spesifikasi](https://www.blackmagicdesign.com/products/blackmagicstudiocamera/techspecs/W-CST-12) · [Manual](https://documents.blackmagicdesign.com/UserManuals/BlackmagicStudioCameraManual4k.pdf?_v=1742540410000)
- **Television** adalah profil umum dengan 1–4 HDMI masuk. Merek, model, ukuran, resolusi, dan fungsi diisi berdasarkan perangkat yang Anda pakai. Sambungan SDI memerlukan converter.

## Pengujian, performa dan data

79 pemeriksaan logika, 74 uji Chrome, 7 simulasi pindah versi, pemeriksaan tipe dan build lulus. Rute otomatis tetap memisahkan 2/2, 8/8, dan 31/31 kabel dengan panjang garis yang saling menimpa nol. Satu contoh yang sengaja terhalang masih menampilkan peringatannya. Simulasi upgrade menjaga ID, posisi, hasil ekspor serta preferensi dan data yang tersimpan. Cadangan aplikasi memakai contoh latihan. Ekspor diagram pribadi dilakukan lewat Download di Play Route.

Pada 200 perangkat dan 400 kabel, waktu menghitung rute berubah dari 13,4 ke 14,3 ms. Delapan uji drag per versi menghasilkan nilai tengah p95 yang sama, 27,8 ms. Jeda terlama meningkat dari 90,3 ke 97,2 ms. Dalam uji berulang dengan 50 kabel terpilih, nilai tengah p95 turun dari 27,9 ke 7,1 ms setelah lapisan pulse dipisah. Hanya satu kabel utama yang menjalankan pulse. [Rincian pengujian](81_M3141_VERIFICATION.md)

## Batasan

- Diagram padat masih dapat tersendat sesaat, termasuk saat menggeser perangkat. Angka performa berasal dari Chrome headless pada PC pengujian.
- Nama panjang dapat membungkus menjadi beberapa baris ketika node sempit. Rekaman pemeriksaan teknis CG EN memakai diagram latihan.
- Audio embedder menawarkan subset format yang sudah dikenal editor. Failover, audio, tally, daya dan remote kamera adalah informasi perencanaan. Kemampuan perangkat nyata belum diuji langsung.

## Checkpoint dan bukti

- Branch lokal `feat/m3141-visual-spectrum-equipment`. Awal `779a7f1`, layout `74dec84`, motion `3cfb275`, perangkat `20d3ae6`. Checkpoint akhir di tag `m3.1.4.1-local`. Commit lengkap dan keadaan source tercatat di Manifest. Branch ini tanpa upstream. Checkpoint dan tag tersedia lokal.
- Paket bukti berisi 22 screenshot aplikasi, 3 screenshot reproduksi awal, 10 rekaman WebM, hasil mentah, cadangan ZIP, dan checksum SHA-256.
- [Checklist pemilik](82_M3141_OWNER_CHECKLIST.md) · [Layout](78_M3141_PATCH_INTEGRITY.md) · [Motion](79_M3141_SPECTRUM.md) · [Perangkat](80_M3141_BROADCAST_EQUIPMENT.md)
