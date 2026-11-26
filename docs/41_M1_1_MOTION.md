# M1.1 Motion dan interaksi canvas

Tombol gelombang di kanan atas membuka Motion & Visual Effects. Pilih Reduced, Standard atau Enhanced. Signal Glow, Animated Signal Flow, Focus Mode, Magnetic Port Snapping dan Smooth Viewport Transitions dapat diatur terpisah dan disimpan di browser. Preferensi Reduced Motion sistem berlaku juga pada mode Enhanced.

Satu kabel yang dipilih memakai jalur SVG yang sama untuk gambar, area klik dan animasi. Pulsa berjalan searah kabel. Dua soket bidirectional menampilkan pulsa dua arah ketika kedua soket benar-benar berada pada mode bidirectional. Source dan destination tetap bisa dikenali tanpa animasi. Focus Mode meredupkan titik lain dengan tetap mempertahankan akses. Klik berulang pada jalur yang bertumpuk berpindah pilihan. Sorotan membantu menginspeksi diagram yang sedang diedit.

Snap bekerja dalam radius 14 piksel layar, pada port kompatibel yang terlihat. Jika dua target terlalu berdekatan, pemilihan tetap manual. Pemberitahuan menampilkan penyebab port ditolak. Fitur ini juga menyediakan daftar input yang bisa dipakai saat port tersembunyi oleh tampilan. Perpindahan kamera bisa dihentikan melalui input pengguna. Animasi dimatikan saat tab tersembunyi. Tampilan gerak berasal dari preferensi dan state UI, sedangkan perubahan graph hanya dibuat oleh perintah pengguna.

## Keputusan arsitektur

ADR M1-U01 mempertahankan React/HTML/SVG dan IndexedDB. Paket rilis memuat katalog dalam bundle lokal. Animasi selektif memakai SVG/CSS dan satu requestAnimationFrame saat kamera berpindah. Frame animasi dan lokasi port yang disorot tidak disimpan sebagai revisi. Viewport disimpan terpisah dari diagram, mengikuti perilaku M1. Penghitungan frame, batas besar dan perbandingan dengan M1 ada di [laporan uji](44_M1_UPGRADE_TESTS_AND_ACCEPTANCE.md).

Penyortiran otomatis, penghindaran objek, penyesuaian jalur fisik, minimap dan animasi stream seluruh diagram berada di luar fitur gerak ini. Transisi antarmuka dan port menggunakan waktu singkat. Preview daftar port memakai efek baca yang sederhana saat port muncul. Pengujian motion mencakup jalur, sorotan, sentuhan dan pengaturan. Uji manual tambahan untuk pemilihan kabel bertumpuk dan preferensi lintas perangkat masih terbuka.
