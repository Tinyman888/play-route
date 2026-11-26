# Play Route M1 siap dicoba

Play Route by PlayMedia sudah bisa dibuka di Windows dan dipakai untuk membuat diagram sendiri. Bahasa antarmuka mengikuti keputusan produk, yaitu English. M1 siap untuk penilaian pemilik.

## Cara buka

Buka folder **Play Route - Preview M1** dan klik dua kali **Buka Play Route.cmd**. Browser akan membuka **http://127.0.0.1:4317/**. Biarkan jendela Play Route terbuka. Jika memakai ZIP, ekstrak seluruh isinya sebelum membuka file tersebut. Jika browser tidak terbuka otomatis, masukkan alamat lokal itu. Preview tidak membutuhkan akun atau koneksi internet.

## Yang sudah bisa dicoba

- Buka contoh Studio A dengan enam perangkat dan lima kabel, atau mulai dari proyek kosong.
- Cari dan tambahkan perangkat dari 12 template generik. Geser perangkat, pindahkan tampilan kanvas, perbesar, perkecil, dan tampilkan seluruh diagram dengan Fit.
- Sambungkan port, lihat pesan ketika port tidak cocok atau dipakai, dan periksa asal serta tujuan kabel di Inspector. Filter kabel berdasarkan jenis sinyal.
- Ganti judul, tambah halaman, simpan otomatis, lalu buka kembali proyek dari daftar lokal. Undo dan Redo tersedia selama sesi editor.
- Unduh cadangan JSON dan impor lagi sebagai salinan. Mode lihat-saja lokal berguna untuk memeriksa diagram tanpa mengubahnya.
- Pilih tema Light, Dark atau System. Tampilan berpindah ke panel yang bisa dibuka-tutup di layar kecil.

## Yang belum selesai

- Kabel memakai jalur sudut siku-siku untuk preview. Belum menghindari perangkat atau hambatan, belum mengatur jalur paralel, belum bisa disetel manual, dan belum menelusuri seluruh alur sinyal.
- Template saat ini bersifat generik. Katalog model pabrikan yang sudah ditinjau, alat untuk membuat template sendiri, dan pengaturan port lanjutan menyusul.
- Belum ada pengelompokan, salin-tempel, pengaturan ulang halaman, riwayat lintas sesi, instalasi PWA, PNG/PDF, jadwal kabel, BOM, patch list atau label cetak.
- Akun, cloud, berbagi tautan, kerja tim, aplikasi Windows terpasang dan langganan ada pada tahap selanjutnya.

## Batasan saat mencoba

- Gunakan Chrome atau Edge versi desktop untuk pengalaman awal. Chrome adalah browser yang benar-benar diuji. Tampilan sentuh 390 dan 768 piksel diuji lewat simulasi Chrome. Safari, Firefox, dan perangkat fisik belum diuji.
- Pada ponsel, teks memang kecil saat diagram penuh ditampilkan sekaligus. Pakai zoom atau **Choose port**. **Fit** berhenti di 10%, sehingga diagram yang sangat tersebar bisa tetap membutuhkan pan.
- Simpan melekat pada profil browser dan alamat lokal. Membersihkan data browser dapat menghapus proyek lokal. Jika penyimpanan gagal atau dua tab menulis salinan yang sama, simpan file cadangan dari tab yang menunjukkan **Memory only**. Salinan dari dua tab belum dapat digabung otomatis.
- Ikon dan warna M1 masih bersifat sementara. Belum ada penilaian tampilan akhir oleh pemilik.

## Hasil verifikasi

**20 uji logika dan penyimpanan** serta **12 uji alur Chrome** lulus. Pengujian mencakup sambung HDMI dan SDI, penolakan sambungan salah, pemindahan perangkat, halaman terpisah, poros zoom, tutup dan buka ulang Chrome, impor dan unduh file, serta cadangan saat penyimpanan gagal. Saya juga memeriksa tangkapan layar dari preview yang sama. [Rincian pengujian](40_M1_ENGINEERING_AND_TESTS.md)

Arsip lengkap memuat preview siap pakai, kode sumber, spesifikasi, hasil uji, dan empat tangkapan layar. M1 selesai untuk ditinjau. M2 menunggu keputusan Anda.
