# Play Route · Validasi tahap master

## Versi untuk ditinjau

Editor lokal mencakup M1.4.2, M2.1, M2.2, dan M3.1. Pilihan Cinematic dari Motion Design Lab sudah disetujui pemilik. Uji penerimaan editor terintegrasi menunggu penilaian pemilik.

| Tahap | Hasil engineering | Yang bisa dicoba |
|---|---|---|
| M1.4.2 | PASS | Buka Settings untuk Cinematic 100%, 480 px/detik, glow 100%, trail 108 px, sorotan ujung, Glide, tema dan font. Pilih kabel dan coba Locate source, Locate destination dan Fit Connection. |
| M2.1 | PASS | Seret perangkat ke kanvas, lihat Full Mode, salin dan tempel atau duplikasi, simpan dan gunakan Workstation Preset, lalu ganti nama tab halaman. |
| M2.2 | PASS | Shift-klik beberapa kabel, ganti atau reset warna, lalu coba Undo dan Redo. Jenis sinyal dan konektor tetap tercatat. |
| M3.1 | PASS WITH NOTES | Bandingkan jalur solid dan putus-putus. Geser penghalang di Routing Exercises agar editor menghitung jalur lagi. |

Motion for React menangani transisi tampilan dan sorotan port. Kabel bergerak mengikuti jalur SVG yang sama dengan garis dan area klik. Saat banyak kabel dipilih, semua mendapat sorotan dan kabel utama mendapat efek bergerak penuh. Status Reduced Motion lama dan dari sistem tetap berlaku.

Workstation Preset memakai penyimpanan lokal My Equipment. Preset menyimpan hardware, alias port dan tampilan perangkat. Signal Label, catatan port dan hubungan kabel tetap berada di proyek. Warna kabel disimpan sebagai bidang opsional pada dokumen v4. Versi lama tetap memiliki warna baku. Jalur otomatis dihitung dari posisi, ukuran dan port perangkat saat diperlukan.

## Menjalankan preview

1. Buka [editor lokal](http://127.0.0.1:4317/). Jika preview berhenti, klik dua kali **Buka Play Route.cmd** di folder proyek.
2. Dari halaman awal pilih **Open Arena Signal Rehearsal**. Contoh ini berisi **Main Production** dan **Routing Exercises**.
3. Gunakan **Project → Download project** untuk membuat salinan proyek yang bisa dipindahkan. Penyimpanan otomatis terikat pada browser dan alamat lokal yang sama.

## Hasil uji

- Baseline editor memiliki 69 uji lulus. Lab terpisah memiliki delapan uji. Tahap M1.4.2 memiliki 73 uji lulus dan M2.1 memiliki 77. M2.2 menambah dua uji pemilihan serta warna. Regresi Escape ketika resize diperbaiki dan diuji ulang.
- Rilis gabungan lulus **93 uji otomatis**. Ada 51 uji logika dan 42 uji browser Chrome, dengan nol gagal dan nol dilewati. Uji browser mencakup 390 dan 768 piksel dalam simulasi sentuh. Pemeriksaan tipe, build produksi dan pemasangan dependensi terkunci di folder terisolasi lulus.
- Motion 14.14.0 berlisensi MIT dan memakai React 19.3.1, yang sesuai dengan rentang dukungan paket. Lisensi font tersedia dalam preview. Routing memakai TypeScript yang sudah ada dalam proyek.
- Preview M1.4 dan M1.4.1 masing-masing dibuka lalu ditingkatkan di alamat uji yang sama dengan profil Chrome terisolasi. ID proyek, halaman, port dan kabel, posisi perangkat, zoom, alias, profil lokal, tema serta Reduced Motion tetap sama. Preview normal memakai alamat semula dan basis data `play-route.local.v1`.
- Pengujian routing mencakup status buntu, jalur arah balik, belokan, perpotongan, perangkat besar dan kalkulasi ulang setelah geser atau resize. Jalur SVG yang terlihat, area klik dan animasi diuji pada editor aktual.

[Ringkasan uji gabungan](../app/evidence/master-scope/stage-d.json) · [Migrasi](../app/evidence/master-scope/migration-m14-m141.json) · [Verifikasi preview](../app/evidence/master-scope/live-preview.json) · [Lisensi Motion](https://github.com/motiondivision/motion/blob/main/LICENSE.md)

## Hasil pengukuran

Perbandingan memakai build M1.4.1 dan M3.1, data sintetis dan pengaturan yang sama, di Chrome 158 pada Windows 11 dengan Ryzen 7 5700X dan RAM 16 GB. Waktu tindakan tester mencakup browser dan Playwright. p95 diambil dari 20 interval layar per tindakan. Angka di bawah memakai milidetik.

| Perangkat / kabel | Impor M1.4.1 → M3.1 | Pan p95 | Gerak kabel terpilih p95 | Routing awal M3.1 |
|---|---:|---:|---:|---:|
| 10 / 10 | 1.288,3 → 309,2 | 20,9 → 13,9 | 11,0 → 7,1 | 4,1 |
| 50 / 100 | 1.374,6 → 1.060,6 | 14,2 → 7,1 | 7,1 → 13,9 | 7,7 |
| 100 / 200 | 2.033,0 → 1.785,9 | 7,7 → 20,8 | 20,9 → 20,8 | 12,1 |
| 200 / 400 | 4.043,6 → 3.468,7 | 20,8 → 20,9 | 20,9 → 7,1 | 20,4 |

Pada 200 perangkat, 400 kabel berhasil dirutekan. Perhitungan awal mengambil 20,4 ms. Perubahan lebar pada satu perangkat menghitung ulang 4 kabel dalam 9,7 ms. Ukuran ini mencakup mesin routing saja.

Pada beban yang sama, p95 drag perangkat adalah 148,5 → 138,8 ms, resize 14,0 → 36,0 ms dan zoom 27,9 → 34,6 ms. Waktu sampai pilihan satu kabel muncul adalah 478,2 → 843,1 ms. Pemakaian heap setelah pembersihan browser adalah 28,0 → 31,2 MiB.

Pada tes 50 pilihan beruntun, hanya 1 kabel mendapat animasi penuh. p95 gerak layar selama pengukuran setelah pemilihan adalah 76,3 ms. Satu aksi drop, duplikasi dan tempel masing-masing mengambil 1.309,7, 565,7 dan 332,8 ms. Pergantian tema mengambil 985,4 ms dan pergantian font 1.332,8 ms. Tindakan seperti pemilihan ulang dan penerapan gaya di browser masih terasa lebih berat pada diagram penuh. Perhitungan jalur berada jauh di bawah waktu total antarmuka. Perbandingan jumlah tugas panjang mencakup aksi berbeda karena versi baru memiliki langkah tambahan.

Beban 300 perangkat / 600 kabel dan 500 perangkat / 1.000 kabel bersifat eksploratif dan belum diuji pada rilis ini.

[Data pembanding M1.4.1](../app/evidence/master-scope/baseline-m141-separated-lanes.json) · [Data M3.1](../app/evidence/master-scope/master-m31-separated-lanes.json)

## Checklist penerimaan pemilik

- [ ] Di Settings, periksa preset Cinematic, slider, font dan empat tema. Aktifkan Reduced Motion dan lihat kabel masih jelas terpilih.
- [ ] Pada satu kabel, klik Locate source dan Locate destination. Pastikan masing-masing port menjadi pusat layar dan kabel tetap dipilih. Coba hentikan geraknya dengan pan atau zoom.
- [ ] Bandingkan Fit Connection dengan Fit Diagram.
- [ ] Seret ATEM atau workstation ke kanvas. Periksa Full Mode, port terakhir, dan perangkat terpilih di Inspector.
- [ ] Alt-seret perangkat, lalu coba Ctrl+C, Ctrl+V, dan Ctrl+D. Pastikan nama atau kode baru muncul dan kabel asli tetap pada perangkat asal.
- [ ] Simpan workstation sebagai preset, tempatkan dua kali, dan ubah satu instance. Coba klik dua kali nama halaman dan simpan dengan Enter.
- [ ] Pilih beberapa kabel dengan Shift. Terapkan warna, Undo, Redo dan reset. Tutup dan buka proyek untuk memeriksa hasil tersimpan.
- [ ] Pada Routing Exercises, pilih kabel arah balik dan ikuti belokannya. Pilih kabel putus-putus, geser perangkat penghalang, lalu lihat status jalurnya berubah.

## Batasan

- Diagram besar masih dapat tersendat. Waktu respons bergantung pada susunan perangkat, browser, komputer, dan jumlah port yang sedang terlihat.
- Perangkat yang terlalu rapat dapat membuat port atau koridor buntu. Jalur paralel bisa berbagi lintasan jika ruang sempit. Pemindahan perangkat dilakukan oleh pengguna.
- Cap atau label kabel dapat tersembunyi jika tidak ada ruang. Data lengkap tetap tersedia di Inspector.
- Drag dari Library diuji dengan tetikus di Chrome Windows. Penambahan lewat klik atau sentuh tetap tersedia. Pembandingan lintas browser dan perangkat fisik belum dilakukan.
- Routing manual, pengaturan internal ATEM/Videohub, penelusuran sinyal antarbanyak perangkat, cloud dan langganan berada di luar tahap ini.

[Keputusan motion dan tampilan](53_STAGE_A2_CINEMATIC_AND_APPEARANCE.md) · [Alur perangkat dan halaman](54_STAGE_B_EQUIPMENT_WORKFLOW.md) · [Pewarnaan kabel](55_STAGE_C_CABLE_EDITING.md) · [Routing](56_STAGE_D_INTELLIGENT_ROUTING.md) · [Matriks pelacakan](../data/master-scope-traceability.json)
