# M1.3 Device Builder, profil, dan keamanan edit

Pilih **My Equipment → Device Builder**. Isi nama, lalu tambahkan grup atau port satu per satu. Grup memakai jenis konektor, fungsi, arah, kuantitas, awalan, nomor awal, padding, pilihan sinyal dan sisi. Detail port bisa ditimpa tanpa mengganti ID fisiknya. Dialog dapat menampilkan 256 antarmuka per profil. Mode Compact, Connected dan Full di preview memakai geometri dan kepala kartu yang sama dengan canvas. Preview Connected yang kosong mencerminkan perangkat sebelum dipatch.

Pada panel lanjutan, informasi pinout, format atau laju sampel dapat ditulis sebagai catatan. Jenis sinyal yang benar-benar dipakai validasi adalah daftar profil yang dipilih. Untuk konektor kustom, kedua ujung harus memiliki kunci keluarga kabel yang sama dan profil sinyal sesuai. Tanpa kunci eksplisit, kabel ditolak. Logical Endpoint dan soket informasional ditampilkan sebagai referensi. Catatan internal bersifat metadata untuk tahap trace mendatang.

## My Equipment dan berkas portabel

Profil tersimpan lokal, dapat digunakan lintas proyek, dicari, difilter, diberi favorit, disalin, dan diekspor. Ikon tiga titik membuka revisi dan opsi hapus. Hanya profil yang tidak dipakai proyek lokal bisa dihapus. Impor memerlukan pratinjau dan konfirmasi simpan. Benturan nama diberi akhiran, dan calon impor memperoleh ID baru. Salinan model pabrikan berlabel User-created dan tetap dapat menyertakan tautan sumber. Daftar berasal dari IndexedDB, terpisah dari pengaturan gerak dan preferensi tampilan.

Gunakan file *nama.playroute-device.json*. Envelope `format: play-route-equipment` berisi versi format 1 dan satu profil. Maksimum 1 MiB dan 256 port. Format memakai daftar bidang yang diizinkan. Data login, konfigurasi aplikasi dan data proyek tidak memiliki bidang di dalam format ini. Catatan yang sengaja ditulis pengguna ikut diekspor. Lihat [schema profil](../data/schemas/equipment-profile.v1.schema.json).

## Revisi, sambungan dan migrasi

ADR M1-U03 memakai ID berbeda untuk profil, perangkat, komponen dan port. Instance menyimpan snapshot versi yang ditanamkan saat ditambahkan. **Update to profile vN** meninjau perubahan sebelum menyimpan. Port dengan identitas fisik yang sama tetap terhubung apabila servis dan arah kompatibel. Tinjauan menunjukkan tambahan, pengurangan, perubahan dan kabel yang terpengaruh. Pilih soket pengganti, batalkan, atau konfirmasi pelepasan kabel secara eksplisit. Satu perintah menyimpan hasil edit dan perubahan kabel. Undo/Redo mengembalikan keadaan graph sebelumnya selama sesi editor.

Format proyek v3 menerima v1 dan M1 v2 dan mempertahankan ID internal, kabel, halaman serta koordinat. ID proyek in-place di IndexedDB tetap sama. Impor sengaja membuat satu salinan proyek dengan ID baru agar data lama aman. Viewport tersimpan terpisah dalam browser dan ikut tersedia saat membuka proyek in-place di alamat yang sama. Memindahkan diagram melalui JSON membawa koordinat perangkat, sedangkan viewport dihitung kembali. Katalog revisi terbaru tidak menimpa snapshot sebelumnya. Record lokal yang gagal validasi dilewati dengan peringatan, dan tidak ditimpa oleh proses migrasi. [Schema proyek](../data/schemas/project.v3.schema.json)
