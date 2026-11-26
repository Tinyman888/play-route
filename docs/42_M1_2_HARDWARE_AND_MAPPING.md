# M1.2 Equipment Library, Workstations dan Live I/O

## Katalog dan sumber

Rilis ini memuat 28 model independen dengan 528 entri soket fisik, dua profil penugasan perangkat lunak, pustaka rakitan workstation, serta template generik M1 di **Configurable & legacy**. Model Blackmagic Design, AVMATRIX, Behringer dan Focusrite diidentifikasi per varian. Gunakan [inventaris mesin](../data/equipment/manufacturer-source-register.json) untuk model, versi, sumber utama, kategori port, daftar soket, batas dan antrean model selanjutnya. [Katalog lokal](../data/equipment/m1-upgrade-catalog.json) berasal dari kode yang dimuat preview.

| Keluarga | Model yang tersedia |
|---|---|
| ATEM | 2 M/E Constellation HD dan 4K, 4 M/E Constellation HD dan 4K |
| Videohub | 20x20 12G dan 40x40 12G |
| DeckLink | Duo 2, Duo 2 Mini, Quad 2, Quad HDMI Recorder, Mini Recorder 4K dan Mini Monitor 4K |
| Micro Converter | HDMI to SDI, SDI to HDMI, BiDirectional SDI/HDMI dalam 3G dan 12G |
| Mini Converter | SDI Distribution dan SDI Distribution 4K |
| HyperDeck | Studio HD Mini |
| AVMATRIX | SD1141, SD1191, SD1151-12G dan SD2080 |
| Audio | Behringer U-PHORIA UMC202HD, Focusrite Scarlett 2i2 Gen 3 dan Gen 4 |

## Standar verifikasi

Catat setiap soket yang dapat diakses dari luar sesuai model yang diteliti, termasuk reference, service dan daya ketika tercantum. Satu soket gabungan dihitung sekali. Mode yang memilih peran tetap memakai identitas soket fisik yang sama. Daya, slot kartu atau SFP kosong dapat dicatat sebagai referensi. Port yang diwakili sebagai informasional tidak dipatch. Posisi di node adalah posisi gambar. Jika dokumentasi produsen menunjukkan konflik, gunakan diagram panel varian yang tepat dan sertakan catatan. Klaim bidang tanpa informasi tetap kosong atau dinyatakan menunggu verifikasi.

ATEM memisahkan keluaran SDI umum dan multiview, termasuk ketika tabel pemasaran menggabungkan jumlahnya. Program, Preview dan AUX adalah peran keluaran yang dapat ditugaskan. Jumlah fisik yang ditinjau 42 untuk masing-masing ATEM 2 M/E dan 83 untuk masing-masing ATEM 4 M/E. Videohub 20x20 dan 40x40 masing-masing 45 dan 86. Tiga DeckLink dengan SDI yang dapat diatur menggunakan satu port untuk Input/Output sesuai mode. Scarlett generasi keempat punya masing-masing dua XLR belakang dan dua TRS depan dengan pasangan input bersama per channel. Dua Mini Distribution memuat 9 BNC dan 1 DC; panel resmi kedua varian tidak mencantumkan port USB. AVMATRIX mengacu pada versi regional yang dicatat di register.

Sumber utama tersedia di [ATEM](https://www.blackmagicdesign.com/products/atemconstellation/techspecs), [Videohub](https://www.blackmagicdesign.com/products/blackmagicvideohub/techspecs), [DeckLink](https://www.blackmagicdesign.com/products/decklink/techspecs), [Micro Converters](https://www.blackmagicdesign.com/products/microconverters/techspecs), [Mini Converters](https://www.blackmagicdesign.com/products/miniconverters/techspecs), [HyperDeck](https://www.blackmagicdesign.com/products/hyperdeckstudio/techspecs), [AVMATRIX Japan](https://avmatrixjp.net/product/distributor/), [Behringer](https://mediadl.musictribe.com/media/PLM/data/docs/UMC/QSG_BE_0805-AAR_U-PHORIA-Series_WW.pdf), [Focusrite Gen 3](https://userguides.focusrite.com/hc/en-gb/articles/23031369212306-2i2-hardware-features) dan [Focusrite Gen 4](https://userguides.focusrite.com/hc/en-gb/articles/19640363197458-Scarlett-2i2-4th-Gen-hardware-features).

## Workstation Builder

Pilih peran, nama dan kode PC. Tambah GPU dengan keluaran yang jumlah dan jenisnya ditentukan pengguna. Tambah kartu DeckLink berdasarkan model dan pilih peran soket yang mendukung konfigurasi. Pasang antarmuka audio sebagai bagian PC atau node terpisah saat menempatkan PC baru. Hubungkan data USB secara eksplisit bila perlu. Menyimpan PC tidak menambahkan kabel. Informasi PCIe memberi konteks untuk pemeriksaan host. Validasi tidak mensimulasikan bandwidth, driver, lane PCIe atau preset pasangan DeckLink. Ketika mengedit PC lama dan beralih dari audio terintegrasi ke terpisah, buat node antarmuka terpisah dari katalog setelah meninjau dampak.

## Mapping dan tampilan

Kabel aktual menjadi sumber rujukan bagi label source/destination. Nama perangkat, komponen, port dan alias tampil berdasarkan ujung kabel yang tersimpan dengan ID. Klik label untuk menuju dan menyorot ujung kabel. Gunakan Inspector untuk mencari port, memfilter status dan jenis, menutup kategori, mengganti alias, mengganti tampilan serta melihat kapasitas terpakai. Compact menyediakan ringkasan dengan jangkar kabel tersembunyi. Connected menampilkan koneksi yang dipakai. Full menampilkan seluruh inventaris lewat Inspector dan halaman port di node untuk perangkat besar. Putar halaman atau gunakan **Locate** untuk menampilkan port tertentu. Label canvas pada soket dengan banyak kabel menampilkan yang pertama dan jumlah sisanya. Inspector menampilkan semua ujung.

ADR M1-U02 menyimpan graph fisik dan snapshot profil sebagai otoritas. Pemetaan dan pilihan tampilan dihitung dari graph, tidak disalin ke berkas proyek. Penugasan internal hanya metadata terbatas. Router dan switcher tidak dianggap meneruskan semua input ke semua output. Pengaturan matrix internal pabrikan, trace bertingkat, pemantauan serta kontrol perangkat tetap untuk tahap berikutnya.
