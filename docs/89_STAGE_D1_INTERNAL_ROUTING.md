# Stage D.1 · Internal Routing Foundation & Videohub

Stage D.1 diterima owner pada branch `feat/stage-d1-internal-routing`. Baseline Stage C `4761248` membawa 201/201 UAT yang telah disetujui. UAT D.1 18/18 PASS, kumulatif 219/219 PASS. Checklist kiriman belum ditandai. Catatan penerimaan ini menggunakan konfirmasi eksplisit owner bahwa seluruh 18 kriteria lulus.

## Implementasi

Inspector perangkat Blackmagic Videohub 20x20 dan 40x40 12G menyediakan **Edit Videohub Routing**. Setiap output SDI memilih satu input atau **Unconfigured**. Satu input boleh dipakai beberapa output. Satu **Apply routing** menerapkan semua perubahan dalam satu Undo/Redo. Assignment milik instance perangkat dan memakai kunci soket profil. Duplicate with Attributes menyalin assignment ke instance independen. Duplicate Node Only memakai default tanpa assignment.

Graf sinyal menyatukan edge kabel, tautan internal tetap, dan crosspoint terkonfigurasi. Traversal dua arah mempertahankan cabang yang bertemu dan menandai feedback loop serta batas rute yang belum diketahui. Cache memakai topologi dan konfigurasi sinyal, sehingga pemindahan, resize, dan perubahan anotasi tidak membangun ulang indeks. Mesin routing canvas serta aturan Signal Label empat hop tetap memakai mekanisme yang ada. Status hardware live tidak diketahui. ATEM, tracing interaktif, dan kontrol hardware belum tersedia.

## Penyimpanan

- Proyek v1–v4 tetap terbuka dengan assignment kosong. Membuka proyek saja tidak menulis ulang record.
- Menyimpan assignment pertama menaikkan proyek ke skema v5. Proyek tetap v5 setelah Undo, pengosongan assignment, atau penghapusan perangkat. Origin dan versi database IndexedDB tetap sama.
- Impor menolak crosspoint invalid dan skema yang tidak didukung. Record yang tidak didukung tetap tersimpan. Jika layout hardware berubah keluar dari profil Videohub yang didukung, assignment lama dibersihkan dalam transaksi edit hardware yang bisa di-Undo.
- Editor sebelum Stage D.1 menolak file v5 dan dapat menampilkan record v5 sebagai proyek yang tidak terbaca. Buka kembali dengan editor yang mendukung v5. Untuk kembali ke editor lama, gunakan cadangan v1–v4 yang dibuat sebelum mengonfigurasi routing internal.

## Verifikasi

Implementasi `685c575` lulus 101 uji logika, 86 uji Chrome, TypeScript, dan build produksi. Seluruh regresi Chrome dijalankan sekali terhadap build produksi pada origin terisolasi. Perubahan crosspoint menghitung ulang nol rute fisik pada fixture. Uji cache memastikan drag dan resize mempertahankan indeks sinyal. Build mencatat peringatan ukuran bundle dan directive pustaka motion.

## UAT owner

1. Buka preview terisolasi di [127.0.0.1:4326](http://127.0.0.1:4326/). Pilih **Open Control Room sample**, lalu klik perangkat **VH-40** dan buka **Edit Videohub Routing**.
2. Pilih Input 01 untuk Output 01, 02, dan 04, lalu Input 02 untuk Output 03. Terapkan. Ganti Output 03 ke Input 03 dan pastikan ketiga output lain masih memakai Input 01.
3. Kosongkan satu output, lalu coba Cancel dan Apply. Pastikan Undo/Redo memulihkan seluruh Apply dalam satu langkah.
4. Duplikasikan perangkat dengan atribut. Ubah assignment pada duplikat dan periksa perangkat asli. Muat ulang, lalu ekspor dan impor kembali. Periksa assignment, kabel, dan grup yang sudah ada.

Jika preview berhenti, jalankan `npm.cmd run dev -- --port 4326` dari folder `app` pada branch Stage D.1. Gunakan sample atau salinan file di preview ini.
