# Play Route by PlayMedia · Project status

- **Milestone lokal M3.1.5 Performance & Reliability.** **PASS WITH NOTES**, menunggu review owner. Kode teruji pada `6a2ab02`, tag `m3.1.5-local`, branch `feat/m315-performance-reliability`. [Verifikasi](docs/84_M315_VERIFICATION.md) · [Audit](AUDIT_STATE.json)
- **Regresi.** 79 uji logika dan 75 uji Chrome lulus. TypeScript dan build produksi lulus. Sebanyak 113 UAT sebelumnya tetap tercatat.
- **200/400.** Median p95 drag tetap 27,8 ms dan frame terlama turun dari 90,3 ke 34,7 ms pada pengujian berpasangan. p95 port selector dari klik hingga frame dialog turun dari 521,9 ke 387,5 ms. Heap setelah GC tetap 33,1 MiB. Seluruh 400 rute berhasil dan fixture routing yang layak tetap tanpa overlap independen.
- **Batas yang diketahui.** Sasaran aspiratif drag dan pembukaan selector belum tercapai. Skenario editor gabungan masih bisa tersendat. Pencarian port p95 bertambah 26,3 ms pada sampel Playwright. Batas perangkat fisik dan label dari M3.1.4.1 tercatat di audit.
- **Checkpoint sebelumnya.** M3.1.4.1 tetap merupakan rilis terakhir yang diterima owner. `m3.1.4.1-local` merujuk ke `fd1d318`. `m3.1.4.1-stable` dan `main` pada GitHub terakhir terverifikasi di `02c2d3f`. Handoff `7a619e0` adalah leluhur branch sprint. [Handoff](docs/handoff/11_NEXT_TASK.md)
