# Laporan pemilik · Play Route M3.1.4

## Keputusan

**PASS WITH NOTES.** Build lokal siap digunakan untuk peninjauan.

## Ringkasan

Kabel yang sejajar lebih mudah diikuti, termasuk saat mendekati banyak port switcher. Sambungan bisa dibuat dengan menyeret dari Output maupun Input. Dialog nama dan tabel port lebih mudah digunakan saat mengedit diagram.

## UAT sebelumnya

Pemilik sudah menyetujui **61/61** pemeriksaan untuk versi terintegrasi M3.1.1–M3.1.3. Tujuh perbaikan baru menunggu peninjauan.

## Penyebab jalur bertumpuk

Router lama memeriksa posisi perangkat, sementara ruas yang sudah dilalui kabel bisa dipakai kabel lain. Dalam uji dua kabel independen, keduanya sebelumnya ditandai berhasil meski berbagi garis sepanjang 225 unit kanvas.

## Cara routing bekerja sekarang

Setiap jalur menyisakan jarak bagi kabel berikutnya. Router mencari alternatif bila satu jalur sudah terpakai. Saat perangkat digeser, jalur yang masih layak bisa dipertahankan. Jika ruang tertutup, kabel tetap tercatat dan terlihat putus-putus. Inspector menunjukkan hambatannya.

## Hasil routing

| Contoh | Jalur terpisah | Tumpang tindih sebelum → sesudah | Jalur buntu sesudah |
|---|---:|---:|---:|
| Dua kabel independen | 0 → 2 | 225 → 0 | 0 |
| Koridor delapan kabel | 0 → 8 | 1.478 → 0 | 0 |
| Workshop 21 perangkat, 31 kabel | 16 → 31 | 3.030 → 0 | 0 |
| Satu port sengaja dihalangi | 0 → 0 | 0 → 0 | 1 |

Tidak ada jalur berhasil yang masuk ke area perangkat dalam contoh pengukuran. Penyilangan 90° masih terlihat dan di workshop naik dari 22 ke 26 saat ruas terpisah. Setelah penghalang digeser sedikit, 30 dari 31 jalur workshop tetap sama.

## Perbaikan interaksi

- Buat kabel dari Output maupun Input. Arah sinyal tetap tersimpan dari Output ke Input. Port yang tidak cocok atau sudah terisi memberi penjelasan. Sambungan yang memerlukan converter membuka pilihan yang sesuai.
- Kartu kecil mengikuti kursor saat perangkat diseret dari Library. Untuk perangkat tinggi, header muncul di titik lepas agar mudah dijangkau.
- **Edit identity** tetap terbuka saat seleksi teks berakhir di luar dialog. Perubahan nama dan kode bisa disimpan atau dibuang lewat konfirmasi.

## Tabel port dan animasi

Kolom SOURCE dan DESTINATION mengikuti isi tabel. Nama panjang membungkus. Ukuran manual dapat dipertahankan dan opsi **Reset Size** mengembalikan ukuran otomatis. Perubahan IN/OUT serta tampilan Full, Connected, atau Compact memakai transisi singkat. Ujung kabel memakai posisi port akhir agar tetap menempel. **Reduced Motion** menghentikan gerakan dekoratif.

## Regresi

Tes mencakup port dan profil perangkat, converter, fiber, DIN–BNC, warna, Undo, pemindahan ujung kabel, Locate Source dan Destination, Fit Connection, serta Fit Diagram. Konfigurasi Cinematic yang disetujui tetap dipakai untuk pengalaman full-motion.

## Kinerja

Pada 200 perangkat dan 400 kabel, routing awal berubah dari **13,2 ke 14,3 ms**. Delapan pengulangan drag menghasilkan median p95 **27,8 ms pada kedua versi**. Dalam satu pengujian gabungan, p95 drag naik dari **14,0 ke 54,2 ms**. Jadi sesekali jeda masih terlihat pada diagram besar. Pada contoh yang sama besarnya, daftar pemilihan port masih bisa membutuhkan sekitar 0,9 detik. Mengganti sambungan lewat daftar itu juga lebih lambat pada uji ini, dari sekitar 0,61 ke 0,81 detik pada p95.

[Pengukuran lengkap](77_M314_PERFORMANCE.md)

## Keutuhan data

Enam uji pindah versi lulus, dari M1.4 hingga M3.1.3 setelah hotfix. ID, letak, sambungan, ukuran, detail port, data perangkat yang relevan, dan pengaturan tampilan terjaga pada salinan uji. Preview tetap memakai `127.0.0.1:4317` dan penyimpanan lokal yang sama.

## Tes

TypeScript, build, **75/75 uji logika** dan **68/68 uji Chrome** lulus tanpa uji gagal atau terlewati. Preview aktif juga diuji di browser terisolasi dengan membuka workshop, membuat kabel dari Input, mengubah arah DeckLink, dan melakukan Undo.

## Catatan yang perlu diketahui

Diagram yang rapat tetap butuh ruang untuk jalur kabel. Full Mode bisa menutupi perangkat yang diletakkan terlalu dekat. Penanda adaptor dan label kabel bergantung pada ruang dan zoom. Workshop dibuat sebagai contoh independen dengan referensi visual Predator League. Pengujian perangkat fisik di lapangan tetap merupakan pemeriksaan terpisah.

## Checkpoint Git

Cabang `feat/m314-professional-routing` dimulai dari hotfix `ad76fea`. Checkpoint tahap yaitu `e68fbf7` (baseline), `6d9439e` (routing), `6d7de88` (interaksi) dan `3b4ec47` (node). Tag lokal `m3.1.4-local` menunjuk commit final. SHA lengkap ada di manifest. Checkpoint ini disimpan lokal.

## Cara buka

Buka [Play Route lokal](http://127.0.0.1:4317/). Pilih **Open Arena Signal Rehearsal**, lalu **Professional Routing Workshop** untuk jalur kabel atau **Interaction Refinement** untuk menguji port dan node. [Panduan buka dan pulihkan](BACA_PREVIEW_M3_1_4_WINDOWS.md)

## Bukti

Folder pengiriman memuat 22 screenshot, sembilan rekaman interaksi, dua contoh impor, hasil uji, pengukuran mentah, cadangan lengkap, dan SHA-256. [Verifikasi](74_M314_VERIFICATION.md)

## Checklist pemilik

[Checklist M3.1.4](75_M314_OWNER_CHECKLIST.md) berisi tujuh perbaikan yang perlu Anda nilai.
