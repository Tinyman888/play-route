# Buka Play Route M3.1.3 dan pulihkan cadangan

1. Untuk peninjauan biasa, buka **Buka Play Route.cmd** di folder proyek. Jika preview sudah berjalan, buka atau muat ulang [Play Route lokal](http://127.0.0.1:4317/).
2. Pilih **Open Arena Signal Rehearsal** lalu **Hardware & Connector Workshop**. Versi contoh ini muncul saat Anda membuka salinan baru dari halaman awal.
3. Untuk pemulihan, periksa SHA-256 ZIP memakai `Get-FileHash -Algorithm SHA256`. Cocokkan dengan file SHA256 yang disertakan. Ekstrak ke direktori tersendiri. Preview siap dijalankan dari hasil ekstrak dan sudah menyertakan `app/dist`.
4. Untuk uji pemulihan yang terpisah dari proyek utama, jalankan `pwsh -NoProfile -File .\Serve-Play-Route.ps1 -Port 4364` dari hasil ekstrak jika PowerShell 7 tersedia. Buka [preview uji](http://127.0.0.1:4364/) di profil Chrome terpisah. Port yang berbeda mempunyai penyimpanan browser terpisah.
5. Untuk memulihkan riwayat Git dari bundle, jalankan `git clone --branch feat/m313-hardware-refinement "Play Route full history.bundle" "Play Route restored"`. Paket juga memuat sumber dan lockfile. Untuk membangun ulang, jalankan `npm.cmd ci` dan `npm.cmd run build` di folder `app`.
6. Simpan data milik Anda secara terpisah. Gunakan **Download** untuk ekspor proyek dan **Export preset** untuk masing-masing preset yang perlu dibawa. ZIP sumber ini hanya membawa contoh sintetis dan hasil uji yang dikemas, sehingga IndexedDB browser Anda tidak termasuk di dalamnya.

Preview standar tetap memakai `http://127.0.0.1:4317/` dan `play-route.local.v1`. Jika tab lama masih terbuka saat mengganti build, muat ulang halaman. Jika launcher mendeteksi proses preview lama yang berbeda, tutup jendela server lama yang Anda jalankan dan buka launcher kembali. Jika Windows PowerShell memblokir file pada profil Anda, jalankan preview lokal dari PowerShell 7 yang sudah tersedia melalui langkah 4 dengan port 4317.
