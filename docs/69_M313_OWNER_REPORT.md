### VERDICT

PASS WITH NOTES. Preview lokal siap untuk UAT pemilik. Batas cakupan hardware dan catatan performa tercantum di bawah.

### NON-TECHNICAL SUMMARY

Library kini menampilkan fungsi perangkat, merek, dan model secara terpisah. Workstation dapat memuat lebih banyak jenis DeckLink. Pada kartu yang mendukung, Anda bisa mengubah IN/OUT langsung di diagram. Jika port masih terhubung, editor menunjukkan kabel yang terdampak dan meminta konfirmasi. Kabel SDI dengan ujung berbeda mendapat tanda seperti **DIN → BNC**. Klik kabel untuk melihat kebutuhan sambungan fisiknya.

**Hardware & Connector Workshop** menyediakan contoh dua kartu DeckLink, ATEM, monitor HDMI dan perangkat fiber. Hasil otomatis di bawah berasal dari aplikasi yang berjalan di Chrome pada komputer ini. Penilaian pemilik masih terbuka.

### STAGE A — EQUIPMENT LIBRARY

Empat ATEM yang terlihat sama adalah model 2 M/E dan 4 M/E untuk HD dan 4K. Tampilan lama memotong akhiran model. Versi ini menampilkan judul fungsi seperti **Video Switcher · 2 M/E 4K** dan baris merek serta model lengkap yang dapat turun baris. Nama asli, identitas, dan favorit tetap terhubung ke profil semula.

Pencarian memakai kata dari nama, merek, fungsi, model, alias katalog, dan kemampuan tercatat. Coba **Fiber**, **DeckLink**, **TX**, **RX**, **Bidirectional**, atau nama model. Ikon membantu membedakan switcher, kartu capture, display, converter, dan perangkat lain. [Rincian Library](63_M313_LIBRARY.md)

### STAGE B — DECKLINK CATALOG

Terdapat **26 profil DeckLink**. Cakupan terdiri dari 19 model aktif di daftar resmi yang diperiksa, termasuk 4 model IP, dan 7 model lama yang sumbernya memadai. Enam identitas yang sudah ada dipertahankan. Terdapat 21 kandidat model lama di daftar riset. Workstation Builder menyediakan pencarian, keluarga, dan fungsi per kartu. [Catatan katalog](64_M313_DECKLINK_CATALOG.md)

| Model | Keluarga | Status | Konektor fisik | Arah atau profil | Sumber resmi | Verifikasi |
| --- | --- | --- | --- | --- | --- | --- |
| DeckLink Duo 2 | Multichannel | Aktif | 5× BNC | 4 independent 3G-SDI connections, or paired driver channels | [Spesifikasi](https://www.blackmagicdesign.com/products/decklink/techspecs/W-DLK-31) | Ditinjau dari sumber + diagram SDK |
| DeckLink Duo 2 Mini | Mini / Micro | Aktif | 5× DIN 1.0/2.3 | 4 independently configurable 3G-SDI connections | [Spesifikasi](https://www.blackmagicdesign.com/products/decklink/techspecs/W-DLK-37) | Ditinjau dari sumber |
| DeckLink Quad 2 | Multichannel | Aktif | 9× DIN 1.0/2.3 | 8 independent 3G-SDI connections, or paired driver channels | [Spesifikasi](https://www.blackmagicdesign.com/products/decklink/techspecs/W-DLK-30) | Ditinjau dari sumber + diagram SDK |
| DeckLink Quad HDMI Recorder | Multichannel | Aktif | 4× HDMI | 4 independent HDMI 2.0b inputs | [Spesifikasi](https://www.blackmagicdesign.com/products/decklink/techspecs/W-DLK-36) | Ditinjau dari sumber |
| DeckLink Mini Recorder 4K | Mini / Micro | Aktif | 1× BNC, 1× HDMI | 1 capture channel with selectable input | [Spesifikasi](https://www.blackmagicdesign.com/products/decklink/techspecs/W-DLK-33) | Ditinjau dari sumber |
| DeckLink Mini Monitor 4K | Mini / Micro | Aktif | 1× BNC, 1× HDMI | 1 monitoring source presented on SDI and HDMI | [Spesifikasi](https://www.blackmagicdesign.com/products/decklink/techspecs/W-DLK-32) | Ditinjau dari sumber |
| DeckLink Mini Recorder HD | Mini / Micro | Aktif | 1× HDMI, 1× BNC | 1 capture channel with selectable SDI or HDMI | [Spesifikasi](https://www.blackmagicdesign.com/products/decklink/techspecs/W-DLK-39) | Ditinjau dari sumber |
| DeckLink Mini Monitor HD | Mini / Micro | Aktif | 1× HDMI, 1× BNC | 1 monitoring source on both outputs | [Spesifikasi](https://www.blackmagicdesign.com/products/decklink/techspecs/W-DLK-38) | Ditinjau dari sumber |
| DeckLink SDI 4K | Standar | Aktif | 3× BNC, 1× DE-9 | Fixed 6G-SDI input and output | [Spesifikasi](https://www.blackmagicdesign.com/products/decklink/techspecs/W-DLK-11) | Ditinjau dari sumber |
| DeckLink Studio 4K | Standar | Aktif | 2× BNC, 2× HDMI, 1× DeckLink Studio breakout (referensi) | Fixed 6G-SDI and HDMI plus the model-specific analog breakout | [Spesifikasi](https://www.blackmagicdesign.com/products/decklink/techspecs/W-DLK-12) | Ditinjau dari sumber |
| DeckLink 4K Extreme 12G | 4K / 8K | Aktif | 4× BNC, 2× HDMI, 1× DeckLink Extreme breakout (referensi), 2× Optical module position (referensi) | Dual-link SDI pairs, HDMI and optional optical daughterboard | [Spesifikasi](https://www.blackmagicdesign.com/products/decklink/techspecs/W-DLK-25) | Ditinjau dari sumber |
| DeckLink 8K Pro G2 | 4K / 8K | Aktif | 5× BNC, 2× HDMI, 1× DE-9 | Up to 4 SDI streams with the documented SDK setup | [Spesifikasi](https://www.blackmagicdesign.com/products/decklink/techspecs/W-DLK-45) | Ditinjau dari sumber |
| DeckLink 8K Pro Mini | 4K / 8K | Aktif | 5× Micro BNC | 4 12G-SDI Micro BNC connectors | [Spesifikasi](https://www.blackmagicdesign.com/products/decklink/techspecs/W-DLK-44) | Ditinjau dari sumber |
| DeckLink Micro Recorder | Mini / Micro | Aktif | 1× Board HDMI header (referensi), 1× Board coax (referensi). HDMI IN atau BNC IN jika breakout dipilih | 1 HD channel with a selected breakout input | [Spesifikasi](https://www.blackmagicdesign.com/products/decklink/techspecs/W-DLK-29) | Ditinjau dari sumber |
| DeckLink SDI Micro | Mini / Micro | Aktif | 3× Board coax (referensi). BNC IN dan OUT jika dua breakout dipilih | Simultaneous HD capture and playback | [Spesifikasi](https://www.blackmagicdesign.com/products/decklink/techspecs/W-DLK-35) | Ditinjau dari sumber |
| DeckLink IP HD | IP | Aktif | 1× RJ45 | One 10GBASE-T port, 2 TX and 2 RX ST 2110 flows up to HD | [Spesifikasi](https://www.blackmagicdesign.com/products/decklinkip/techspecs/W-DLK-42) | Ditinjau dari sumber |
| DeckLink IP HD Optical | IP | Aktif | 1× SFP+ (referensi) | One 10GBASE-LR SFP+ port, 2 TX and 2 RX ST 2110 flows up to HD | [Spesifikasi](https://www.blackmagicdesign.com/products/decklinkip/techspecs/W-DLK-43) | Ditinjau dari sumber, modul optik sebagai referensi |
| DeckLink IP/SDI HD | IP | Aktif | 3× BNC, 1× RJ45 | 2 configurable 3G-SDI connections and shared ST 2110 flows | [Spesifikasi](https://www.blackmagicdesign.com/products/decklinkip/techspecs/W-DLK-41) | Ditinjau dari sumber |
| DeckLink IP 100G | IP | Aktif | 2× QSFP28 (referensi), 1× 6-pin 2×3 (referensi) | Up to 8 UHD ST 2110 channels with redundant network links | [Spesifikasi](https://www.blackmagicdesign.com/products/decklinkip/techspecs/W-DLK-46) | Ditinjau dari sumber, modul optik sebagai referensi |
| DeckLink Duo | Multichannel | Lama | 5× BNC | 2 fixed SD/HD-SDI input/output pairs | [Spesifikasi](https://www.dve-x.com/fileadmin/user_upload/produkte/Blackmagic/PDFs/Decklink/Desktop_Video_Manual_October_2012.pdf#page=53) | Ditinjau dari sumber |
| DeckLink Quad | Multichannel | Lama | 9× DIN 1.0/2.3 | 4 fixed SD/HD-SDI input/output pairs | [Spesifikasi](https://www.dve-x.com/fileadmin/user_upload/produkte/Blackmagic/PDFs/Decklink/Desktop_Video_Manual_October_2012.pdf#page=57) | Ditinjau dari sumber |
| DeckLink SDI | Standar | Lama | 3× BNC, 1× DE-9 | 1 fixed HD-SDI input/output pair | [Spesifikasi](https://www.dve-x.com/fileadmin/user_upload/produkte/Blackmagic/PDFs/Decklink/Desktop_Video_Manual_October_2012.pdf#page=58) | Ditinjau dari sumber |
| DeckLink Optical Fiber | Standar | Lama | 3× BNC, 1× DE-9, 1× Optical module position (referensi) | Fixed coaxial HD-SDI and a removable Optical SDI module | [Spesifikasi](https://www.dve-x.com/fileadmin/user_upload/produkte/Blackmagic/PDFs/Decklink/Desktop_Video_Manual_October_2012.pdf#page=56) | Ditinjau dari sumber, modul optik sebagai referensi |
| DeckLink Studio 2 | Standar | Lama | 2× BNC, 2× HDMI, 1× DeckLink Studio breakout (referensi) | Fixed HD-SDI and HDMI with a separate Studio breakout | [Spesifikasi](https://www.dve-x.com/fileadmin/user_upload/produkte/Blackmagic/PDFs/Decklink/Desktop_Video_Manual_October_2012.pdf#page=59) | Ditinjau dari sumber |
| DeckLink HD Extreme 3D+ | 4K / 8K | Lama | 4× BNC, 2× HDMI, 1× DeckLink Extreme 3 breakout (referensi) | 3G-SDI in/out A and B, HDMI and analog breakout | [Spesifikasi](https://www.dve-x.com/fileadmin/user_upload/produkte/Blackmagic/PDFs/Decklink/Desktop_Video_Manual_October_2012.pdf#page=54) | Ditinjau dari sumber |
| DeckLink 8K Pro | 4K / 8K | Lama | 5× BNC | 4 12G-SDI BNC connectors, four sub-device mode documented | [Spesifikasi](https://documents.blackmagicdesign.com/UserManuals/DeckLinkSDKManual.pdf) | Ditinjau dari sumber + diagram SDK |

### Model di daftar riset

Model berikut belum memiliki bukti revisi fisik dan batas operasi yang memadai untuk dimasukkan ke katalog aktif.

- Original DeckLink
- DeckLink HD
- DeckLink HD Plus
- DeckLink Plus
- DeckLink Pro
- DeckLink SP
- DeckLink SP PCIe
- DeckLink Studio
- DeckLink HD Studio
- DeckLink Extreme
- DeckLink Extreme PCIe
- DeckLink HD Extreme
- DeckLink HD Extreme 2
- DeckLink HD Extreme 3
- DeckLink HD Extreme 3D
- DeckLink HD Pro PCIe
- DeckLink HD Pro 4:2:2 PCI-X
- DeckLink HD Pro 4:4:4 PCI-X
- DeckLink Mini Recorder (original)
- DeckLink Mini Monitor (original)
- DeckLink 4K Extreme (original)

[Register sumber lengkap](../data/equipment/m313-decklink-source-register.json) · [Sumber adaptor, breakout dan channel](../data/equipment/m313-connector-source-register.json)

### STAGE C — PHYSICAL PORT CONFIGURATION

- Tombol IN/OUT muncul pada port yang didukung. **Quick Port Configuration** memberi pilihan All Input, All Output, Balanced, atau paired full duplex bila terdokumentasi. Port berarah tetap tidak dapat diganti arah. Port yang belum ditentukan meminta pilihan arah.
- Pada **Duo 2**, port fisik SDI 1–4 berurutan dari ujung konektor REF. Dalam mode independen nomor channel software masing-masing **1, 3, 2, 4**. Pada **Quad 2**, posisi fisik SDI 1–8 berurutan dari ujung REF, dengan channel software **1, 5, 2, 6, 3, 7, 4, 8**. Saat mode paired, pasangan 1/2, 3/4, dan seterusnya berbagi satu channel. Port ganjil menjadi IN dan port genap menjadi OUT.
- **Physical Port Map** memperlihatkan urutan, jenis konektor, status, dan channel yang sudah diverifikasi. Klik untuk menyorot port atau pilih **Locate** untuk menuju port. Pada model dengan orientasi yang belum diketahui, Inspector menampilkan daftar konektor.
- **Cancel** mempertahankan rangkaian awal. **Disconnect & Change** hanya memutus sambungan yang tercantum. **Undo** mengembalikan arah dan kabel dalam satu langkah. Preset workstation dapat diperbarui atau disimpan sebagai preset baru. Kabel dan catatan proyek tetap menjadi bagian dari diagram. [Rincian konfigurasi](65_M313_PHYSICAL_PORTS.md)

### STAGE D — CONNECTOR ADAPTATION

Adaptor pasif yang didukung mencakup DIN 1.0/2.3 ↔ BNC dan Mini BNC ↔ BNC untuk SDI sampai 3G, serta HDMI standar ↔ Mini HDMI atau Micro HDMI untuk format SD/HD yang sesuai. Kasus HDMI tanpa format tetap bersyarat dan perlu memastikan rating kabel. Pemeriksaan jenis sinyal, arah, ketersediaan port, format dan modul optik tetap berlaku.

Badge mengikuti arah dari sumber ke tujuan. **Show Adapter Indicators** mengatur badge secara terpisah dari label kabel. Saat sambungan dipindah, Inspector dan badge mengambil informasi dari ujung yang baru. Converter Assist dan Fiber Link menampilkan kebutuhan adaptor pada segmen yang sesuai. Library mencantumkan adaptor serta breakout Blackmagic untuk Micro Recorder dan SDI Micro. [Rincian adaptor dan breakout](66_M313_CONNECTOR_ADAPTATION.md)

### DATA INTEGRITY

Lima build lama diuji di profil Chrome terpisah dengan alamat yang sama sebelum dan sesudah upgrade. M1.4, M1.4.1, M3.1, M3.1.1 dan M3.1.2 mempertahankan rekaman IndexedDB, isi ekspor, posisi, identitas port/kabel, tema, alias, dan Reduced Motion. Preset M3.1 sampai M3.1.2 dan proyek converter/fiber M3.1.2 juga berhasil dibuka. Uji awal menemukan tiga penanda USB yang tadinya tertulis eksplisit sebagai false hilang dari hasil ekspor. Nilainya sekarang dipertahankan dan pemeriksaan lima versi lulus ulang. [Bukti migrasi](../app/evidence/m313/migration.json)

### AUTOMATED TESTING

| Pemeriksaan | Hasil |
| --- | --- |
| Baseline M3.1.2 | 58 uji logika + 51 uji Chrome lulus |
| Uji baru M3.1.3 | 10 uji logika + 8 uji Chrome |
| Suite akhir | 127 lulus. 68 uji logika dan 59 uji Chrome. 0 gagal, 0 dilewati. |
| TypeScript dan build produksi | Lulus |
| Pemeriksaan kode | Pemeriksaan whitespace Git dan sintaks skrip Node lulus |
| Migrasi | 5/5 versi lulus, termasuk proyek converter/fiber M3.1.2 |
| Rujukan pintasan | Settings → Keyboard Shortcuts diverifikasi di Chrome |
| Pemulihan | ZIP dan Git bundle berhasil dipulihkan. Chrome membuka Workshop, mengubah arah port, membuat sambungan DIN–BNC dan menjalankan Undo/Redo. |

[Catatan verifikasi](67_M313_VERIFICATION_AND_RECOVERY.md) · [Bukti pengujian](../app/evidence/m313/) · [Matriks persyaratan](../data/m313-traceability.json)

### PERFORMANCE

Kedua build produksi diukur pada PC yang sama di Chrome. Baseline adalah build M3.1.2 yang masih berjalan di alamat lokal normal. Data di bawah memakai contoh dengan tata letak yang sama. Durasi interaksi browser juga mencakup waktu alat uji.

| Perangkat / kabel | Hitung rute (ms) | Pilih kabel (ms) | Jeda drag p95 (ms) | Heap setelah GC (MiB) |
| --- | ---: | ---: | ---: | ---: |
| 10 / 10 | 2,5 → 2,5 | 53,1 → 58,0 | 20,9 → 7,1 | 8,8 → 9,4 |
| 50 / 100 | 5,5 → 4,9 | 79,9 → 87,5 | 13,8 → 7,0 | 14,3 → 15,0 |
| 100 / 200 | 7,3 → 8,1 | 153,1 → 155,9 | 13,9 → 20,8 | 20,0 → 20,9 |
| 200 / 400 | 14,7 → 12,5 | 342,6 → 297,5 | 20,9 → 48,5 | 31,7 → 32,8 |

Pada beban 200/400, seluruh 400 rute berhasil. Menggeser satu perangkat menghitung ulang 4 rute. Dari 50 pilihan kabel, 1 kabel utama menjalankan trail. Uji khusus drag menyelang-selingkan dua build dengan 9 pengulangan per build. Median dari p95 per pengulangan adalah **27,8 → 34,7 ms**. Pengukuran singkat berfluktuasi, sehingga angka drag satu kali pada tabel perlu dibaca bersama uji berulang.

| Interaksi pada 200 perangkat / 400 kabel | M3.1.2 → M3.1.3, median (ms) | M3.1.2 → M3.1.3, p95 (ms) |
| --- | ---: | ---: |
| Buka pemilih port | 909,5 → 854,2 | 2013,2 → 993,6 |
| Cari port | 345,6 → 245,4 | 541,0 → 356,2 |
| Terapkan sambung ulang | 777,4 → 655,0 | 1272,2 → 727,9 |
| Jeda saat menyeret ujung kabel | 6,9 → 6,9 | 7,1 → 7,0 |
| Buka rak Hardware Devices | 315,8 → 334,9 | 373,0 → 489,2 |
| Cari model DeckLink | 196,5 → 203,5 | 209,3 → 224,6 |
| Buka Workstation Builder | 466,3 → 478,9 | 604,2 → 587,4 |
| Pilih model Quad 2 | 113,6 → 131,7 | 133,4 → 157,6 |
| Ganti tampilan port | 155,7 → 161,1 | 189,1 → 199,2 |

Pada layar 950 px, membuka panel Library untuk 10 perangkat memerlukan median **42,8 → 45,5 ms**.

Uji adaptor menambahkan 100 sambungan yang memenuhi syarat pada diagram 200/400. Menyalakan badge kembali memerlukan median **131,8 ms**, dengan 2 badge berada dalam area pengujian setelah Fit Connection. Heap setelah pembersihan pada skenario adaptor ini **29,3 → 30,7 MiB**.

| Alur pada Workshop | Median (ms) | p95 (ms) |
| --- | ---: | ---: |
| Buka Physical Port Map | 34,9 | 42,0 |
| Buka Quick Port Configuration | 62,5 | 77,0 |
| Ubah arah satu port | 65,4 | 65,6 |
| Pasang converter dan segmennya | 105,4 | 113,2 |
| Pasang jalur fiber dan segmennya | 98,0 | 113,1 |

Alur Workshop diukur lima kali setelah pemanasan. Pemilih sambungan diukur delapan kali per ukuran. Angka lengkap untuk 10, 50, 100, dan 200 perangkat tersedia di bukti mentah. [Beban umum](../app/evidence/m313/perf-after.json) · [Sambung ulang](../app/evidence/m313/advanced-after.json) · [Katalog, adaptor dan Workshop](../app/evidence/m313/hardware-performance.json) · [Drag berulang](../app/evidence/m313/drag-compare.json)

### KNOWN LIMITATIONS

- Sebagian model lama masih ada di daftar riset karena diagram fisik atau revisinya belum lengkap. Bracket yang belum terverifikasi ditampilkan sebagai daftar konektor. Profil paired hanya tersedia untuk model dan konfigurasi yang terdokumentasi.
- Adaptor otomatis meliputi pasangan dan batas laju yang telah ditinjau. Sambungan campuran 6G/12G dan UHD HDMI memerlukan bukti spesifik untuk kabelnya. Micro BNC berbeda dari Mini BNC.
- Breakout Studio dan Extreme yang lebih kompleks tetap berupa referensi. Koneksi jaringan optik DeckLink IP memerlukan modul yang sesuai. Simulasi tidak mengukur sinyal, daya optik atau kualitas kabel fisik. Daftar kebutuhan perangkat lengkap masih di luar tahap ini.
- Badge dapat berubah jadi simbol ringkas pada zoom sedang. Pada zoom sangat rendah, jalur terhalang, atau ruang yang terlalu sempit, rincian tetap tersedia di Inspector. Pengujian otomatis menggunakan Chrome di Windows. Penilaian visual dan pemasangan perangkat nyata masih menunggu pemilik.
- Pada diagram 200 perangkat, pemilih port masih bisa terasa lambat dan jeda saat menyeret perangkat berubah antarulangan. Performa total juga bergantung pada posisi perangkat, jumlah konektor, dan perangkat keras komputer. Uji drag berulang menemukan p95 yang lebih tinggi pada build baru.

### GIT CHECKPOINT

| Titik pemulihan | Commit |
| --- | --- |
| Awal M3.1.2 | `224a084` |
| Baseline M3.1.3 | `6945c70` |
| Stage A | `5f1bdf6` |
| Stage B | `9c46353` |
| Stage C | `623232b` |
| Stage D | `3f378c3` |

Cabang lokal `feat/m313-hardware-refinement`. Hash commit akhir dan status working tree saat pengemasan dicatat dalam manifest pengiriman. Tag `m1.4-handoff` tetap di `d83a766`. Tidak ada push, merge ke cabang stabil, atau deployment.

### LOCAL PREVIEW

Buka **Buka Play Route.cmd** dari `D:\Main Repo Folder\Play Route`, atau gunakan [Play Route lokal](http://127.0.0.1:4317/). Pilih **Open Arena Signal Rehearsal**, lalu tab **Hardware & Connector Workshop**. Gunakan salinan sintetis yang baru untuk mengikuti checklist. [Cara buka dan pulihkan](BACA_PREVIEW_M3_1_3_WINDOWS.md)

### EVIDENCE

Folder pengiriman menyertakan 23 tangkapan layar aplikasi, lima rekaman, ekspor sintetis Arena Signal Rehearsal, hasil uji mentah, dan backup ZIP berisi kode, build, dokumentasi, Git bundle dan petunjuk pemulihan. SHA-256 cadangan tersedia di folder yang sama. Ekspor proyek pribadi dan preset disimpan terpisah dari cadangan program.

### OWNER ACCEPTANCE

M3.1 sudah disetujui pada 26/26. UAT pemilik untuk M3.1.1 dan M3.1.2 ditunda. M3.1.3 dan pengujian gabungan menunggu peninjauan pemilik. [Integrated Master UAT](68_M313_INTEGRATED_OWNER_UAT.md)
