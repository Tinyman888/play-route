# Buka dan pulihkan Play Route M3.1.4 di Windows

1. Buka atau muat ulang [Play Route lokal](http://127.0.0.1:4317/). Jika aplikasinya belum berjalan, klik **Buka Play Route.cmd** dari folder proyek. Jika PowerShell bawaan dibatasi pada PC ini, jalankan `pwsh -NoProfile -File .\Serve-Play-Route.ps1` dari folder proyek dengan PowerShell 7.
2. Dari halaman awal, pilih **Open Arena Signal Rehearsal**. Buka **Professional Routing Workshop** untuk melihat 21 perangkat dan 31 kabel. Untuk mencoba sambungan dan perubahan port, buka **Interaction Refinement**. Contoh baru dibuat sebagai salinan lokal.
3. Untuk memulihkan arsip, jalankan `Get-FileHash -Algorithm SHA256 "Play Route M3.1.4 - Backup Lengkap.zip"` dan cocokkan dengan **SHA256.txt**. Ekstrak ke folder tersendiri. Di folder hasil ekstrak sudah ada build yang bisa dipakai dan sumber proyek.
4. Untuk mencoba hasil ekstrak secara terpisah, jalankan `pwsh -NoProfile -File .\Serve-Play-Route.ps1 -Port 4377` dan buka [preview pemulihan](http://127.0.0.1:4377/) di profil Chrome terpisah. Port yang berbeda memakai penyimpanan browser terpisah.
5. Untuk memulihkan riwayat Git, jalankan `git clone --branch feat/m314-professional-routing "Play Route full history.bundle" "Play Route restored"`. Untuk membangun ulang, jalankan `npm.cmd ci` lalu `npm.cmd run build` dari folder `app`.

Preview standar tetap memakai `http://127.0.0.1:4317/` dan database `play-route.local.v1`. Untuk mencadangkan proyek pribadi, gunakan **Download project JSON** di aplikasi dan ekspor preset pribadi melalui **Export preset**. ZIP ini berisi proyek contoh sintetis, build, sumber, dan bukti pengujian.
