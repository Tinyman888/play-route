# M1 upgrade · uji dan kriteria penerimaan

## Bukti uji

M1 awal lulus 20 uji logika dan 12 uji browser. M1.1 lulus 20 uji logika dan 14 uji browser. M1.2 menambah 5 uji logika peralatan dan 2 alur browser. Paket akhir lulus **29 uji logika dan 21 uji browser**, serta typecheck dan build produksi. Suite akhir, log build, hasil uji pindah server pada alamat yang sama, rekaman dan data pengukuran tersedia di [bukti aplikasi](../app/evidence/m1-upgrade/). Dua peringatan bundler terkait arahan `use client` di dependensi ikon tercatat pada build yang berhasil. Hasil fungsi editor diuji lewat build terpaket.

| Alur | Hasil dan bukti |
|---|---|
| Buka tanpa akun, buat diagram dan buka ulang draft | Suite editor, migrasi lokal dan contoh Control Room. Migrasi memindah server asli ke build baru pada alamat yang sama. Enam perangkat, lima kabel, ID, halaman dan koordinat dipertahankan. Tanpa permintaan HTTP eksternal saat uji. |
| Susun workstation, dua DeckLink, pilih Input/Output dan audio | Browser mengonfigurasi vMix dengan dua GPU, dua DeckLink dan Behringer terintegrasi. Skenario Observer PC menguji Scarlett Gen 4 sebagai node terpisah dan penghapusan pasangan via Undo. |
| Tambah ATEM, Videohub, AVMATRIX dan konverter | Inventaris 28 profil divalidasi terhadap data sumber. Browser menguji ATEM 2/4 M/E, Videohub 40x40, diagram dengan SD1141 dan HyperDeck. Rekaman katalog memperlihatkan model terkait. Perangkat fisik tidak diuji. |
| Hubungkan perangkat, pulsa, pilih sumber, mode tampilan | Suite motion, hardware dan Control Room menguji snap, validasi, sorotan, label, Click to Locate, alias dan profil port. Rekaman 01 dan 02 menunjukkan alurnya. |
| Bangun profil sendiri, simpan, pakai ulang, impor/ekspor | Browser membangun switcher 22 port dari 9 grup dan membuka kembali profil. Router 80 port menguji navigasi hingga soket terakhir. Rekaman 03 menunjukkan preview dan library lokal. |
| Ubah revisi yang terhubung, remap, putuskan dan Undo | Browser menguji pelepasan terkonfirmasi akibat perubahan mode DeckLink dan remap kabel pada profil kustom. IndexedDB menguji revisi, penulisan bentrok dan perlindungan penghapusan profil. |
| Tema dan responsif | Tema default mengikuti sistem. Pilihan gelap atau terang tersedia secara manual. Suite asli menguji tombol dan alur sentuh pada 390 dan 768 piksel. Capture menampilkan tema terang dan ponsel. |

Cakupan mesin ada di [matrix](../data/m1-upgrade-traceability.json) dan [register port](../data/equipment/manufacturer-source-register.json). Mode tambahan yang tidak diuji pada perangkat fisik dan varian lain yang belum ditinjau tercatat di register.

## Kinerja sebelum dan sesudah

Chrome 158.0.8127.88 dalam mode headless, Windows 11 Pro 10.0.26300, Ryzen 7 5700X, RAM 16 GiB, tampilan 1440×900. Pengujian membandingkan dua build terpaket pada PC yang sama. Beban berasal dari fixture v2 yang sama. Nilai berikut adalah p95 interval frame dari 20 sampel per aksi, satu putaran per beban. Angka yang lebih kecil berarti interval frame lebih singkat.

| Perangkat / kabel | Pan M1 → Upgrade | Zoom M1 → Upgrade | Drag M1 → Upgrade | Kabel terpilih M1 → Upgrade | Upgrade Reduced |
|---|---:|---:|---:|---:|---:|
| 10 / 10 | 7,0 → 7,0 ms | 7,1 → 7,1 ms | 7,0 → 7,0 ms | 7,0 → 7,0 ms | 7,0 ms |
| 50 / 100 | 7,0 → 7,0 ms | 7,0 → 7,0 ms | 7,0 → 18,1 ms | 7,0 → 7,0 ms | 7,0 ms |
| 100 / 100 | 7,0 → 14,0 ms | 7,0 → 7,1 ms | 11,1 → 27,8 ms | 7,0 → 14,0 ms | 7,0 ms |
| 100 / 200 | 7,0 → 13,9 ms | 13,8 → 7,0 ms | 13,8 → 22,3 ms | 7,0 → 14,0 ms | 7,0 ms |
| 200 / 400 | 7,0 → 13,8 ms | 7,0 → 7,0 ms | 7,1 → 54,2 ms | 7,1 → 34,7 ms | 7,0 ms |

Pada beban terbesar, impor naik 456,5 → 488,2 ms, pemilihan kabel 132,2 → 239,4 ms dan penambahan perangkat hingga status tersimpan 174,0 → 263,4 ms. Perkiraan heap JavaScript naik 18,1 → 18,2 MiB pada beban tertinggi dan bervariasi pada beban lain. Saat contoh Control Room berisi model perangkat dan pemetaan, p95 pan/zoom tercatat 7 ms. Perubahan pratinjau sampai 80 port tercatat 24,6 ms. Satu sambungan HDMI sampai status tersimpan tercatat 100,6 ms, termasuk aksi Playwright. Pencarian di build awal memakai HDMI Source dan di upgrade memakai DeckLink Duo 2, sehingga angkanya mengukur pekerjaan UI yang berbeda. Data JSON menyimpan semua nilai, metode, versi browser serta ukuran beban. Pengujian ini tidak mendukung klaim 60 FPS untuk semua perangkat atau semua skenario. Regresi drag padat tercatat terbuka. Mode Reduced membantu pulsa kabel dan tidak menghilangkan kemacetan drag.

Jalankan ulang dari app setelah `npm ci` dan setelah kedua preview berjalan pada origin terpisah. Tetapkan `PLAY_ROUTE_BASELINE` dan `PLAY_ROUTE_TEST_URL`, lalu jalankan `node scripts/benchmark-upgrade.mjs`. Untuk migrasi in-place, berikan path skrip server lama lalu baru ke `node scripts/verify-local-upgrade.mjs`. Pengujian itu memakai port sementara 4322.

## Penilaian owner

1. Jalankan preview dan buat proyek baru. Tambahkan Production PC, pilih jumlah output GPU, tambahkan Duo 2 dan kartu DeckLink kedua, lalu beri tiap soket peran Input atau Output. Pilih Behringer atau Focusrite.
2. Tambahkan atau inspeksi ATEM, Videohub, distributor AVMATRIX dan konverter Blackmagic. Hubungkan port yang cocok. Pilih kabel dan amati pulsa. Klik Source atau Destination. Bandingkan Compact, Connected dan Full.
3. Buat perangkat kustom berisi grup video, audio, monitoring, data, kontrol dan daya. Simpan ke My Equipment, tempatkan, lalu hubungkan port yang cocok. Tutup dan buka kembali browser. Periksa nama perangkat, alias, koneksi dan profil.
4. Edit profil tersebut di My Equipment. Pilih perangkat yang dipasang dan tinjau **Update to profile vN**. Coba batalkan, pindahkan kabel ke port kompatibel, atau putuskan kabel secara sadar. Coba Undo dan Redo.
5. Tulis keputusan persetujuan setelah menilai alur. Catat keterbatasan pada [laporan owner](45_M1_UPGRADE_LAPORAN_PEMILIK.md).

