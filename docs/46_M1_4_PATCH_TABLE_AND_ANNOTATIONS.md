# M1.4 · Patch table, anotasi sinyal, dan kompatibilitas

This document describes the historical M1.4 implementation. [The M1.4.1 decision](50_M1_4_1_CANVAS_MOTION.md) supersedes automatic canvas Signal Label captions and fixed patch-table dimensions.

## Node dan geometri

Node dengan bank kiri dan kanan mengikuti **Input | Source | Destination | Output**. Bank kiri dan kanan tumbuh independen dan tidak membuat port tambahan untuk mengisi kekosongan. Kelompok antarmuka muncul sebagai judul bagian pada Full. Baris normal 32 unit dunia. Baris dengan beberapa kabel valid memanjang sesuai jumlah rujukan. Port atas dan bawah mendapat baris tepi tersendiri. Lebar dibatasi untuk teks, dan bank tepi tumbuh dengan jumlah antarmuka. Nama dan rujukan panjang dapat dibaca di tooltip atau Inspector.

Full menyertakan semua port terdaftar, termasuk port tidak terhubung, daya/informasi dan konektor tambahan. Tidak ada paginasi, kategori tersembunyi atau gulir di dalam node. Kelompok anak di Inspector tetap dapat ditutup untuk pencarian. Connected hanya menampilkan port terhubung dengan kemungkinan membuka satu port saat memilih atau mencari. Compact menyimpan titik kecil untuk koneksi terpasang. Posisi dunia node tidak bergeser saat mode berubah. Node Full bisa bertumpuk dengan node tetangga pada proyek lama sampai dipindah pengguna.

**ADR M1.4-01** mempertahankan renderer HTML/SVG. Tata letak deterministik menghasilkan ukuran, baris, dan posisi anchor dari kumpulan port yang sama. Titik port, hit area, snap, SVG dan pulsa memakai koordinat itu. Saat menyeret, transform tampilan memindahkan badan node, dan hanya rute yang menempel pada node yang dihitung ulang. Rute lain menggunakan objek geometri yang sama. Pulsa memakai transform di lapisan terpisah dengan kecepatan sepanjang segmen rute yang sama. Pengaturan Motion dan peringatan rute tetap berlaku. Rute penghindar hambatan dan penataan otomatis berada di fase lain.

## Anotasi dan kebijakan teks kabel

Setiap port perangkat punya Signal Label (80 karakter) dan Port Notes teks biasa (2.000 karakter). ID soket, nama fisik, alias, fungsi perangkat dan metadata teknis tetap berbeda. Mode Full menampilkan label lokal. Kolom Source menampilkan label dari port sumber kabel langsung. Label penerima tetap tersimpan sendiri dan tidak diganti dengan label warisan. Penerusan dari input ke output internal memerlukan penugasan yang belum tersedia di rilis ini. Port dengan banyak kabel valid menampilkan semua rujukan pada baris yang melebar.

Edit cepat di node melalui klik ganda, atau fokus tombol lalu tekan Enter. Enter menyimpan, Escape membatalkan. Inspector juga memiliki dialog edit Signal Label dan Port Notes. Catatan kosong menghapus isi. Catatan tidak ditafsirkan sebagai markup. Undo dan Redo memakai transaksi proyek. Saat profil perangkat diubah, catatan dan label dipertahankan untuk soket yang ID stabilnya tetap cocok.

**ADR M1.4-02** menyimpan label/catatan port, pilihan warna header, dan nama/label kabel di dokumen. Teks warisan dihitung dari graph. Pada canvas, label manual kabel ditampilkan lebih dulu, diikuti Signal Label sumber jika berbeda. Saat label manual kosong, nama kabel menjadi teks utamanya. Bila keduanya kosong, hanya Signal Label yang muncul jika tersedia. Kabel tanpa nama atau label sumber tetap tanpa caption. ID dan teks lengkap dapat dilihat di Inspector. Teks di canvas memakai segmen lurus dan posisi bebas kotak perangkat atau label yang sudah dipasang. Pada area padat, caption yang tak mendapat tempat dilewati. Visibility hanya menyembunyikan caption dan tidak mengubah graph.

Header dapat memakai warna bawaan kategori, warna template sebelumnya, preset, atau warna kustom per instance. Warna teks hitam atau putih dipilih dari luminans latar. Palet kabel dan konektor memakai warna sinyal sendiri.

## Penyimpanan dan migrasi

Schema proyek v4 menambah `Port.signalLabel`, `Port.notes`, `Device.headerColor`, opsi `Cable.name` dan `Cable.label`, serta `Project.presentation`. Pembaca masih menerima v1, v2 dan v3 serta mempertahankan ID, koordinat, fungsi dan alias. Nama kabel yang ada dipertahankan. Ekspor memuat data baru. Impor portabel membuka salinan dengan ID proyek baru, dan ujung kabel berikut ID portnya tetap utuh. Setelah menyimpan dengan M1.4, gunakan M1.4 untuk membuka dokumen v4. Arsip sebelumnya adalah cadangan build M1.3.

**ADR M1.4-03** menyimpan pilihan mode per perangkat dan visibilitas label per proyek sebagai preferensi workspace, terpisah dari revisi graph. Keduanya dibawa dalam snapshot ekspor. Viewport dan tema tetap di penyimpanan lokal browser pada alamat yang sama. Profil pabrikan tidak menerima anotasi pribadi. File My Equipment tetap schema profil v1. [Schema dokumen](../data/schemas/project.v4.schema.json)

