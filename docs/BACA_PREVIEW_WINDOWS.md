# Buka Play Route di Windows

1. Ekstrak seluruh folder jika Anda membukanya dari ZIP.
2. Klik dua kali **Buka Play Route.cmd**. Biarkan jendela PowerShell terbuka selama memakai aplikasi.
3. Browser akan membuka [Play Route lokal](http://127.0.0.1:4317/). Klik **Open Control Room sample** untuk mencoba diagram berisi 11 perangkat dan 10 kabel, atau **New project** untuk mulai dari kosong.

Jika preview M1 lama masih terbuka, tekan Ctrl+C pada jendela preview tersebut sebelum menjalankan launcher baru. Upgrade memakai alamat yang sama, sehingga proyek M1 tersimpan dapat dibuka lewat browser dan profil Windows yang sama. Gunakan **Download** sebelum memindahkan proyek ke profil browser lain atau membersihkan data browser.

## Coba tiga alur

- Klik kabel atau label **Source** pada input ATEM. Play Route menuju ujung kabel yang tepat dan menyorot arahnya. Buka **Motion & Visual Effects** melalui ikon di kanan atas untuk menyalakan Focus Mode atau memilih Reduced.
- Buka **Equipment Library → Hardware Devices**. Cari ATEM, Videohub atau SD1141. Klik nama model untuk melihat port. Buka **Workstations → Workstation Builder** untuk menambahkan GPU, DeckLink dan pilihan antarmuka audio.
- Buka **My Equipment → Device Builder**. Buat grup port, ubah jumlahnya dan lihat kartu berubah. Pilih **Save and place**, lalu klik canvas. Revisi profil dari My Equipment tidak mengubah instance lama. Pilih perangkat di proyek, klik **Update to profile vN**, lalu tinjau kabelnya.

Proyek dan profil tersimpan di browser. Tautan spesifikasi pabrikan membutuhkan internet jika dibuka. Semua tindakan mendesain dan menyimpan dapat dilakukan dari preview lokal.
