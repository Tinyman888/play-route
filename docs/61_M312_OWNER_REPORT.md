# Laporan pemilik · Play Route M3.1.2

27 November 2026 · Preview lokal untuk penilaian pemilik

## VERDICT

**PASS WITH NOTES.** Alur utama M3.1.1 dan M3.1.2 tersedia untuk diuji. Catatan utama adalah cakupan model serta format yang terdokumentasi, dan jeda yang masih terlihat pada diagram besar.

## NON-TECHNICAL SUMMARY

Buka **Buka Play Route.cmd** di folder proyek atau buka [Play Route lokal](http://127.0.0.1:4317/). Dari halaman awal, pilih **Open Arena Signal Rehearsal**, lalu pilih tab **Converter & Fiber Workshop**. Tab ini berisi proyek contoh yang dibuat khusus untuk latihan.

## M3.1.1 RESULTS

- Klik kanan perangkat lalu pilih **Copy Node**. Gunakan **Paste Node Only** untuk mulai dari pengaturan dasar atau **Paste with Attributes** untuk membawa konfigurasi, alias, dan tampilan. Salinan mempunyai ID sendiri. Kabel, Signal Label, dan Port Notes tetap melekat pada proyek asal.
- Klik kanan perangkat, kabel, halaman, atau ruang kosong untuk membuka tindakan yang sesuai. Penghapusan menampilkan jumlah kabel yang terdampak dan dapat dibatalkan dengan **Undo**.
- **Workstation Builder** bisa menyimpan preset sekaligus menempatkan perangkat atau menempatkannya sekali saja. Preset tersimpan di **Workstations**. Rak **Software Systems** tersembunyi sampai ada fungsi yang bisa dipakai. Proyek lama dengan entri itu masih dapat dibuka.
- Seret ujung kabel atau pilih **Change Source** dan **Change Destination** dari Inspector. Port yang bisa dipakai muncul sementara. Port penuh meminta penyelesaian. Pilih dua kabel untuk **Swap Sources** atau **Swap Destinations**.

## M3.1.2 RESULTS

- Pilih output HDMI lalu input SDI, atau lakukan sebaliknya. **Converter Required** menampilkan pilihan model, format, dan pengaturan yang dibutuhkan. Pilih model untuk memasang perangkat dan dua kabel. Format yang belum dideklarasikan menghasilkan pilihan bersyarat.
- Pilih kabel SDI berbahan tembaga lalu klik **Convert to Fiber Link**. Pilih transmitter dan receiver, isi panjang bila perlu, lalu konfirmasi. Editor memasang dua alat dan tiga kabel. Warna bawaan kabel optik adalah amber. Anda bisa mengubahnya dari Inspector.
- Pada Mini Converter Optical Fiber 12G, **Configure Optical Module** menentukan apakah port LC tersedia. Penggantian yang berdampak pada kabel membuka halaman peninjauan.
- **Video Format** pada port menerima format seperti 1080p59.94 dan 1080p60 sebagai dua pilihan berbeda. Signal Label dapat diteruskan sepanjang jalur converter yang tercatat dan ditampilkan sebagai **Converter-derived Signal Label**.

## HARDWARE VERIFICATION

| Pabrikan | Model | Jalur yang diverifikasi | Antarmuka fisik yang ditinjau | Status dan sumber |
|---|---|---|---|---|
| Blackmagic Design | Micro Converter HDMI to SDI 3G | HDMI → SDI | 1 HDMI in, 2 SDI out, USB-C | Aktif. [Spesifikasi Micro Converter](https://www.blackmagicdesign.com/products/microconverters/techspecs) |
| Blackmagic Design | Micro Converter SDI to HDMI 3G | SDI → HDMI dan loop SDI | 1 SDI in, loop SDI, 1 HDMI out, USB-C | Aktif. [Spesifikasi Micro Converter](https://www.blackmagicdesign.com/products/microconverters/techspecs) |
| Blackmagic Design | Micro Converter BiDirectional SDI/HDMI 3G | Dua arah independen | 1 in dan 1 out per jenis video, USB-C | Aktif. [Spesifikasi model 3G](https://www.blackmagicdesign.com/ae/products/microconverters/techspecs/W-CONU-17) |
| Blackmagic Design | Micro Converter HDMI to SDI 12G | HDMI → SDI sampai UHD 60 | 1 HDMI in, 2 SDI out, USB-C | Aktif. [Spesifikasi Micro Converter](https://www.blackmagicdesign.com/products/microconverters/techspecs) |
| Blackmagic Design | Micro Converter SDI to HDMI 12G | SDI → HDMI sampai UHD 60 dan loop SDI | 1 SDI in, loop SDI, 1 HDMI out, USB-C | Aktif. [Spesifikasi Micro Converter](https://www.blackmagicdesign.com/products/microconverters/techspecs) |
| Blackmagic Design | Micro Converter BiDirectional SDI/HDMI 12G | Dua arah independen sampai UHD 60 | 1 in dan 1 out per jenis video, USB-C | Aktif. [Spesifikasi model 12G](https://www.blackmagicdesign.com/products/microconverters/techspecs/W-CONU-13) |
| Blackmagic Design | Mini Converter Optical Fiber 12G | 2 arah Optical SDI independen | BNC SDI in/out, slot SFP, DC. LC TX/RX dari modul 3G, 6G atau 12G | Aktif dengan modul. [Spesifikasi](https://www.blackmagicdesign.com/products/miniconverters/techspecs) · [Manual](https://documents.blackmagicdesign.com/UserManuals/BlackmagicConvertersManual.pdf) |
| AVMATRIX | Mini SC1221 | HDMI → 3G-SDI | 1 HDMI in, 2 BNC out, USB daya revisi terbaru | Aktif. [Manual](https://www.avmatrixusa.com/wp-content/uploads/2026/07/Mini-SC1221-User-Manual-250523.pdf) |
| AVMATRIX | Mini SC1112 | 3G-SDI → HDMI dan loop SDI | SDI in, loop BNC, HDMI out, USB daya revisi terbaru | Aktif. [Spesifikasi](https://avmatrixjp.net/product/signal-converter/sc1112/) |
| AVMATRIX | SC1221-12G | HDMI → 12G-SDI dan loop HDMI | HDMI in/loop, 2 BNC out, USB-C | Aktif. [Manual](https://www.avmatrixusa.com/wp-content/uploads/2026/07/SC1221-12G-User-Manual-240906-.pdf) |
| AVMATRIX | SC1112-12G | 12G-SDI → HDMI dan loop SDI | SDI in/loop, HDMI out, USB-C | Aktif. [Manual](https://www.avmatrixusa.com/wp-content/uploads/2026/07/SC1112-12G-User-Manual-240906.pdf) |
| AVMATRIX | SC1120 | SDI → HDMI, loop SDI, scaler untuk timing terpilih | BNC utama/backup/loop, HDMI out, AV/audio, Micro USB, DC | Aktif untuk input utama. [Manual](https://www.avmatrixusa.com/wp-content/uploads/2026/07/SC1120-User-Manual-2017.1.15.pdf) |
| AVMATRIX | SC2031 | HDMI → SDI, scaler untuk timing terpilih | HDMI/AV in, 3 BNC out, audio, Micro USB, DC | Aktif untuk HDMI. [Manual](https://www.avmatrixusa.com/wp-content/uploads/2026/07/SC2031-User-Manual-2019.2.19.pdf) |
| AVMATRIX | SC2030 | HDMI↔SDI, satu sumber aktif, scaler untuk timing terpilih | 1 HDMI in/out, BNC in dan 2 BNC out, analog audio in, Micro USB, 2 DC | Aktif dengan pilihan input yang sesuai. [Spesifikasi](https://avmatrixjp.net/product/signal-converter/sc2030/) |
| AVMATRIX | SC2020-12G | HDMI↔SDI elektrik dan loop, dengan mode yang sesuai | HDMI dan SDI in/loop, 2 out per jenis, SFP, USB-C, DC | Jalur elektrik aktif. Slot SFP ditampilkan sebagai referensi. [Manual](https://www.avmatrixusa.com/wp-content/uploads/2026/07/SC2020-12G-User-manual-2602.pdf) |
| AVMATRIX | FE1121 TX | SDI → Optical SDI | BNC in/loop, LC TX, USB-C | Aktif dengan RX satu model. [Manual](https://www.avmatrixusa.com/wp-content/uploads/2026/07/FE1121-3G-1310nm-User-Manual-250523.pdf) |
| AVMATRIX | FE1121 RX | Optical SDI → SDI | LC RX, 2 BNC out, USB-C | Aktif dengan TX satu model. Batas pabrikan 20 km untuk 3G. [Manual](https://www.avmatrixusa.com/wp-content/uploads/2026/07/FE1121-3G-1310nm-User-Manual-250523.pdf) |
| AVMATRIX | FE1121-12G TX | SDI → 12G Optical SDI | BNC in/loop, LC TX, USB-C | Aktif dengan RX satu model. [Manual](https://www.avmatrixusa.com/wp-content/uploads/2026/07/FE1121-12G-1310nm-User-Manual-250523.pdf) |
| AVMATRIX | FE1121-12G RX | 12G Optical SDI → SDI | LC RX, 2 BNC out, USB-C | Aktif dengan TX satu model. Batas pabrikan 10 km. [Manual](https://www.avmatrixusa.com/wp-content/uploads/2026/07/FE1121-12G-1310nm-User-Manual-250523.pdf) |

**Dikecualikan dari rekomendasi pasti**. SC2040-3G belum punya bukti primer yang cukup untuk varian dan modulnya. Modul optik SC2020-12G belum cukup jelas untuk jaminan pasangan. SFP lintas pabrikan, SC, multimode, dan Ethernet optik memerlukan verifikasi tambahan. [Daftar sumber dan rincian port](../data/equipment/m312-converter-source-register.json)

## ENGINEERING DECISIONS

Satu pemasangan converter atau fiber adalah satu perubahan yang dapat dibatalkan utuh. Saat mengganti sambungan, ID dan label lama tinggal pada satu segmen yang mempertahankan ujung lama. Kabel optik punya ID dan panjang sendiri. Pencarian converter memakai aturan lokal. Pengaturan perangkat fisik tetap dilakukan di alatnya.

## DATA INTEGRITY

Dokumen tetap v4. Penyimpanan tetap di `play-route.local.v1` pada alamat normal. Pengujian migrasi memakai profil Chrome terpisah dan contoh buatan. Uji membandingkan ID, posisi, ukuran, mode tampilan, kabel, warna, label, catatan, profil peralatan, preset yang didukung, tampilan, dan Reduced Motion. Ketika file proyek lama masih menyimpan versi komponen atau kode profil, pembaca baru mempertahankannya.

Migrasi M1.4, M1.4.1, dan M3.1 lulus pada alamat uji yang sama sebelum dan sesudah pembaruan. Ketiga rekaman IndexedDB tetap utuh. Proyek M3.1 juga mempertahankan ukuran manual, mode Full, warna dan label kabel, Signal Label, Port Notes, serta preset workstation uji.

## TESTING

- Baseline M3.1 di PC ini. 51 uji logika dan 42 uji browser lulus.
- M3.1.1 menambah 2 uji logika dan 4 uji browser. M3.1.2 menambah 5 uji logika dan 5 uji browser.
- Hasil paket terintegrasi. **58 uji logika dan 51 uji Chrome lulus**, 0 gagal dan 0 dilewati. TypeScript dan build produksi lulus. Rolldown menampilkan peringatan directive dari dependensi Motion yang sudah digunakan sebelumnya. Motion 14.14.0 berlisensi MIT dan rentang dependensinya menerima React 19. Versi React terpasang 19.3.1.
- UAT lama M3.1 sudah disetujui pemilik pada **26/26**. UAT M3.1.1 dan M3.1.2 masih menunggu hasil pemilik.

## PERFORMANCE

Pengukuran di Windows 11, Ryzen 7 5700X, RAM 16 GiB, Chrome 158.0.8127.88 dengan jendela uji 1440×900. Tabel membandingkan M3.1 dan M3.1.2 pada susunan diagram yang sama.

| Perangkat / kabel | Hitung rute awal, ms | Pilih kabel, ms | Jeda frame drag p95, ms | Jeda frame 1 kabel terpilih p95, ms | Memori JS akhir, MiB |
|---|---:|---:|---:|---:|---:|
| 10 / 10 | 2,3 → 2,1 | 52,6 → 48,7 | 13,9 → 20,8 | 7,0 → 7,0 | 8,8 |
| 50 / 100 | 4,2 → 5,2 | 89,5 → 86,9 | 13,9 → 13,9 | 7,1 → 7,0 | 14,3 |
| 100 / 200 | 7,4 → 7,5 | 138,7 → 143,7 | 22,2 → 14,6 | 7,1 → 13,9 | 20,0 |
| 200 / 400 | 11,4 → 12,0 | 264,7 → 274,9 | 27,7 → 47,1 | 20,8 → 20,8 | 31,7 |

Pada 200 perangkat dan 400 kabel, semua 400 rute berhasil pada contoh ini. Mengubah satu node menghitung ulang 4 rute. Saat 50 kabel dipilih, 1 kabel utama menjalankan animasi trail. Jeda frame pemilihan banyak kabel p95 27,7 ms. Tugas CPU paling lama pada skenario ini 580 ms. Ekor jeda saat menyeret dan mengubah ukuran lebih tinggi dibanding baseline pada beban terbesar.

| Alur pada 200 perangkat / 400 kabel | p95 |
|---|---:|
| Buka pemilih port sebelum → sesudah optimasi | 1132,2 → 903,2 ms |
| Pencarian port di pemilih | 343,7 ms |
| Simpan perpindahan port dari pemilih | 646,2 ms |
| Jeda frame drag ujung kabel | 7,0 ms |
| Evaluasi rekomendasi converter | 0,21 ms |
| Terapkan perubahan graph converter | 0,47 ms |
| Terapkan perubahan graph fiber | 0,60 ms |
| Hitung ulang Signal Label pada graph fiber | 1,91 ms |

Uji perubahan internal memakai 48 sampel pada modul yang digunakan editor. Waktu pemilih mencakup delapan interaksi browser per ukuran dan durasi otomasi. Angka sebelum dan sesudah berasal dari build yang hanya berbeda pada optimasi pemilih. Tidak ada ukuran 300 atau 500 perangkat pada pengujian ini. [Angka mentah beban utama](../app/evidence/m311-m312/m312-performance.json) · [Angka mentah alur koneksi](../app/evidence/m311-m312/m312-advanced-performance.json)

## KNOWN LIMITATIONS

- Pilihan perangkat hanya mencakup jalur dan timing yang tercatat. Skala UHD ke HD, HDCP, EDID, serta semua timing, firmware, dan varian hardware membutuhkan pemeriksaan tersendiri.
- Panjang fiber adalah angka rencana berdasarkan dokumentasi. Pengujian ini menggunakan diagram dan browser. Pemasangan fisik, kondisi konektor dan daya optik aktual membutuhkan pengukuran lapangan.
- Untuk perangkat berport banyak, mode Full dapat memenuhi layar. **Fit Connection**, **Locate Source**, dan **Locate Destination** membantu membuka lokasi secara bertahap. Semua jalur melalui mesin routing yang sama, yang dapat menandai koridor sempit sebagai **Route blocked**.
- Video dan screenshot menangkap diagram contoh. Hasil peralatan nyata dan penilaian visual pemilik masih terbuka.

## GIT CHECKPOINT

Cabang lokal `feat/m311-m312`. Baseline `0fd9ba2` dan M3.1.1 `0d1d2d3` tersimpan. Commit terbaru M3.1.2 tercatat dalam manifest paket. Referensi `m1.4-handoff` tetap di `d83a766`. Status cabang dan cadangan dibuktikan oleh manifest. Belum ada push atau deployment.

## PREVIEW

Jalankan **Buka Play Route.cmd** dari folder D:/Main Repo Folder/Play Route. Saat server berjalan, buka [Play Route lokal](http://127.0.0.1:4317/). Pilih **Open Arena Signal Rehearsal**, lalu tab **Converter & Fiber Workshop**. Paket cadangan juga menyertakan launcher dan file preview siap dipakai.

## OWNER ACCEPTANCE CHECKLIST

- [ ] Dari perangkat berkonfigurasi, bandingkan **Paste Node Only** dan **Paste with Attributes**.
- [ ] Simpan satu workstation dengan **Save Preset & Add to Canvas**. Gunakan kembali dari **Workstations**.
- [ ] Pada tab Workshop, pindahkan **DECKLINK OUT 01** dari **SDI IN 01** ke **SDI IN 02**. Uji Undo, Redo, dan pembatalan.
- [ ] Pilih kabel **KEY** dan **FILL**, lalu tukar tujuan. Pastikan warna dan nama kabel masih sesuai.
- [ ] Sambungkan **Observer PC HDMI OUT** ke port SDI kosong. Pilih converter, periksa node dan dua sambungan, lalu Undo.
- [ ] Sambungkan **SDI PROGRAM** ke **Production HDMI monitor**. Bandingkan dengan upaya menyambungkan sumber UHD ke input HD.
- [ ] Pada kabel **SDI STAGE → Remote LED processor**, jalankan **Convert to Fiber Link**. Periksa tiga segmen, warna amber, dan kemampuan Undo.
- [ ] Coba melepas modul yang sedang terhubung. Pastikan editor meminta tinjauan. Coba juga pasangan FE1121 TX ke FE1121-12G RX dan periksa alasan penolakannya.
- [ ] Uji **Locate Source**, **Locate Destination**, **Fit Connection**, tema, dan **Reduced Motion**. Tutup dan buka lagi untuk memeriksa proyek.

Untuk rincian engineering, lihat [keputusan arsitektur](60_M312_CONVERTER_AND_OPTICAL_ADR.md), [hasil M3.1.1](59_M311_ADVANCED_EDITING.md), dan [bukti otomatis](../app/evidence/m311-m312/).
