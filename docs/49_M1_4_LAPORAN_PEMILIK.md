# Play Route M1.4 · Laporan pemilik

**Putusan engineering · PASS WITH NOTES.** Preview lokal sudah siap dinilai. Klik dua kali **Buka Play Route.cmd**, biarkan jendelanya terbuka, lalu buka [Play Route lokal](http://127.0.0.1:4317/). Muat ulang tab lama jika masih terbuka. Pilih **Open Esports Lab sample** untuk melihat 16 perangkat dan 22 kabel. [Petunjuk lengkap](BACA_PREVIEW_M1_4_WINDOWS.md)

## Yang berubah

- Node memakai urutan **Input | Source | Destination | Output**. Pilih **Full** di Inspector untuk menampilkan seluruh antarmuka, termasuk yang belum terhubung. **Connected** menampilkan port terhubung dan **Compact** meringkas perangkat.
- Klik dua kali label sinyal atau ikon edit kecil pada baris port. **Enter** menyimpan dan **Escape** membatalkan. Tambahkan catatan panjang dari **Port Notes** di Inspector atau lewat klik kanan titik port.
- Label dari port keluaran muncul otomatis di **Source** perangkat yang tersambung langsung. Klik rujukannya untuk menuju port dan kabel. Matikan **Cable labels** di bawah canvas jika ingin menyembunyikan tulisan pada kabel.
- Pilih **Header color** di Inspector untuk memakai preset, memilih warna sendiri, atau kembali ke warna bawaan.

## Hasil dan batas

Proyek lama tetap dapat dibuka di alamat yang sama. Uji migrasi M1.3 mempertahankan 11 perangkat, 10 kabel, alias, posisi, tampilan, tema, dan profil My Equipment. Seluruh 50 uji sebelumnya lulus kembali. Paket M1.4 lulus 64 uji secara keseluruhan. [Hasil uji dan perbandingan kinerja](48_M1_4_QA_AND_PERFORMANCE.md)

Pada uji 200 perangkat dan 400 kabel, impor membutuhkan sekitar 1,1 detik dari 0,55 detik sebelumnya. Menyeret perangkat hampir setara, sedangkan menggeser diagram dan pulsa sesekali tersendat. **Reduced** dapat mengurangi beban pulsa. Mode Full dapat membuat node yang sudah berdekatan saling menutupi, dan caption kabel yang tidak mendapat ruang bisa dilewati. Detailnya tetap terlihat di Inspector.

Penugasan internal ATEM dan Videohub, penelusuran melalui beberapa perangkat, dan penghindaran rintangan kabel masih tertunda. M2 menunggu persetujuan terpisah.

[Bukti layar dan rekaman](../../Play%20Route%20-%20Preview%20M1.4/Bukti/INDEKS.md) · [Checklist penilaian](47_M1_4_OWNER_ACCEPTANCE.md)

