# Stage D.2 · ATEM Internal Routing

Stage D.2 diterima owner dengan 20/20 PASS dan UAT kumulatif 239/239. Commit teruji `4a9c001`. Tag stabil `advanced-internal-routing-stage-d2-stable` mencakup handoff portabel.

## Profil dan konfigurasi

| ATEM Constellation | M/E | Input SDI | Output SDI yang dapat ditetapkan sebagai AUX |
| --- | ---: | ---: | ---: |
| 2 M/E HD | 2 | 20 | 12 |
| 2 M/E 4K | 2 | 20 | 12 |
| 4 M/E HD | 4 | 40 | 24 |
| 4 M/E 4K | 4 | 40 | 24 |

Output bernomor dapat memilih input SDI langsung atau bus Program/Preview dari M/E yang didukung. AUX merupakan fungsi output SDI pada keempat profil ini. Multiview, webcam, dan port lain tetap mengikuti profil fisik yang sudah ada. [Spesifikasi resmi](https://www.blackmagicdesign.com/products/atemconstellation/techspecs/W-ATC-03) · [Manual ATEM, Using Outputs](https://documents.blackmagicdesign.com/UserManuals/ATEM_Constellation_Switchers_Manual.pdf?_v=1692860410000)

**M/E sources** mengatur pilihan input Program dan Preview per bank. **AUX outputs** mengatur sumber tiap output secara independen. Satu sumber atau bus dapat dipakai beberapa output. **Apply routing** menyimpan kedua bagian dalam satu langkah Undo/Redo. Duplikat dengan atribut memperoleh salinan konfigurasi yang independen. Node Only memakai profil tanpa assignment.

Bus bersifat logis dan tidak menambah port fisik. Graf membedakan edge pemilihan input dari edge assignment AUX. Trace melalui bus menandai komposisi tidak diketahui, meskipun input pilihannya terlihat. Graf mengikuti fan-out dan menandai feedback. Downconversion, generator internal, cascade M/E, keyer, DVE, dan transisi belum dimodelkan. Semua pengaturan bersifat planned dan status hardware live tidak diketahui.

## Penyimpanan

Proyek v1–v5 tetap terbaca tanpa mengisi assignment ATEM. Proyek Videohub saja dapat tetap v5. Assignment ATEM pertama menaikkan proyek ke v6 dan Undo atau pengosongan konfigurasi tidak menurunkannya. Editor hingga D.1 menolak v6. Gunakan cadangan sebelum assignment ATEM jika perlu membuka proyek di editor lama. Impor memvalidasi bank, input, dan output terhadap model. Perubahan ke profil hardware lain membersihkan assignment lama dalam transaksi yang bisa di-Undo. Origin review terpisah dari penyimpanan proyek harian.

## Verifikasi

Implementasi `4a9c001` lulus 109 uji logika, 87 uji Chrome, TypeScript, dan build produksi. Regresi Chrome dijalankan terhadap build produksi terisolasi. Uji persistensi membuka kembali IndexedDB dan menguji round-trip v6 berisi ATEM dan Videohub. Fixture tidak menghitung ulang rute fisik saat konfigurasi ATEM berubah. Uji cache memastikan perubahan geometri mempertahankan indeks sinyal. Build mencatat peringatan ukuran bundle.

## UAT owner

1. Buka [preview terisolasi](http://127.0.0.1:4327/) dan pilih **Open Control Room sample**. Pilih node **ATEM** dan buka **Edit ATEM Routing**.
2. Atur M/E 1 Program ke SDI IN 01, Preview ke SDI IN 02, dan M/E 2 Program ke SDI IN 03.
3. Di **AUX outputs**, pilih M/E 1 Program untuk SDI OUT 01 dan 02. Pilih SDI IN 04 langsung untuk OUT 03. Ubah satu AUX dan periksa output lain. Jalankan Apply, Undo, lalu Redo.
4. Muat ulang atau ekspor dan impor salinan proyek. Pastikan konfigurasi dan kabel tetap sama. Periksa juga node VH-40 atau impor salinan proyek D.1 yang sudah berisi assignment Videohub.

Jika preview berhenti, jalankan `npm.cmd run dev -- --port 4327` dari folder `app` pada branch D.2.
