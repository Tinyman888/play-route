# Play Route · Laporan pemilik M1 Upgrade

Preview M1.1, M1.2 dan M1.3 sudah siap dinilai di Windows. Buka **Buka Play Route.cmd**, lalu pilih **Open Control Room sample** untuk mencoba 11 perangkat dan 10 kabel. Anda juga bisa membuat proyek kosong. [Petunjuk membuka](../../Play%20Route%20-%20Preview%20Upgrade/BACA%20DULU.md)

## Yang sudah bisa dipakai

- Pilih kabel untuk melihat arah aliran dan dua port yang terhubung. Klik label sumber atau tujuan untuk menuju perangkat dan port yang tepat. Mode gerak dapat dikurangi lewat ikon kanan atas.
- Tambahkan model pabrikan dari Equipment Library. Cari port, periksa pemakaiannya, beri alias, dan pilih tampilan Compact, Connected atau Full. Workstation Builder dapat menampung beberapa GPU dan DeckLink, serta antarmuka audio terintegrasi atau terpisah saat membuat PC baru.
- Buat perangkat dengan Device Builder. Simpan ke My Equipment, gunakan kembali di proyek lain, atau pindahkan profil dengan file ekspor. Perubahan profil hanya berlaku pada instance yang Anda pilih untuk diperbarui. Jika perubahan memengaruhi kabel, Play Route meminta pilihan sebelum menyimpan.

Tersedia **28 model dengan inventaris port yang ditinjau dari dokumentasi pabrikan**. Katalognya mencakup empat ATEM Constellation 2/4 M/E HD dan 4K, Videohub 20×20 dan 40×40, enam DeckLink, enam Micro Converter, dua Mini Distribution, HyperDeck Studio HD Mini, empat AVMATRIX, UMC202HD dan Scarlett 2i2 Gen 3/4. [Daftar model dan sumber](42_M1_2_HARDWARE_AND_MAPPING.md)

Proyek M1 lama bisa dibuka di browser dan alamat lokal yang sama. Uji memakai proyek asli M1 dengan enam perangkat dan lima kabel, lalu membandingkan ulang ID, posisi dan kabel setelah server diganti. Tetap unduh salinan sebelum pindah browser atau membersihkan data. [Bukti migrasi](../app/evidence/m1-upgrade/same-origin-migration.json)

## Batas yang perlu diketahui

- Diagram padat bisa tersendat saat menyeret perangkat atau menampilkan pulsa kabel. Pada uji 200 perangkat dan 400 kabel, keduanya lebih lambat dari M1 awal. Pilihan Reduced mengurangi beban pulsa. [Hasil pengukuran](44_M1_UPGRADE_TESTS_AND_ACCEPTANCE.md)
- Port dan sinyal adalah rencana. Patch internal Videohub/ATEM, penelusuran sinyal melewati beberapa perangkat, detour kabel otomatis, serta kontrol perangkat fisik masih tertunda. Pengujian katalog dilakukan terhadap dokumentasi dan tampilan aplikasi. [Batas katalog](../data/equipment/manufacturer-source-register.json)
- DeckLink 8K Pro, tambahan converter AVMATRIX, kamera, monitor, audio embedder, fiber dan varian lain masih dalam antrean verifikasi. Preset kartu berpasangan dan batas driver/PCIe juga belum dimodelkan. [Antrean seluruh model](../data/equipment/manufacturer-source-register.json)
- Versi review berjalan lokal. Alur online, instalasi PWA, installer Windows, laporan lanjutan dan penagihan masih mengikuti tahap masing-masing.

[24 tangkapan layar dan tiga rekaman](../../Play%20Route%20-%20Preview%20Upgrade/Bukti/INDEKS.md) · [Unit, browser dan checklist penilaian](44_M1_UPGRADE_TESTS_AND_ACCEPTANCE.md)

M2 menunggu penilaian dan persetujuan Anda.
