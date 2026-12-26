# XEN AI 5.0

Ruang kreatif Xin untuk chat, editor, alat bantu dan game. Versi ini melanjutkan aplikasi dari commit `e92ce546df4bb3b0ea1eba245d1bba3584ab3712` di `woyinibuatwebsite-hash/Xen-Ai`.

## Neon City · Tampilan dan fitur lokal

Tema awal Neon City memakai ilustrasi WebP responsif. Tema Langit, Anime BG, tema terang, dan latar URL pilihan pengguna tetap tersedia di Pengaturan. Di HP, menu bawah membuka chat, koleksi prompt, studio, tools, dan game. Menu samping tetap memuat navigasi lengkap.

- **Ruang prompt** menyediakan delapan contoh. Tombol penanda di kolom chat bisa menyimpan draf atau teks pesan pengguna. Pakai memasukkan isi ke draf tanpa mengirimkannya. Pilih Tersimpan untuk mencari, mengubah, menghapus, mengekspor, atau mengimpor koleksi JSON. Impor melewati duplikat dan menolak isi yang rusak. Maksimal 200 item, 4.000 karakter per prompt, dan 4 MB per berkas impor.
- **Cari di chat ini** menelusuri pesan yang dimuat di percakapan saat ini. Gunakan Enter dan Shift+Enter untuk berpindah.
- **Code Studio** menyimpan versi HTML, CSS, dan JS melalui Versi atau Ctrl/Cmd+S. Memulihkan versi memerlukan konfirmasi dan menjalankan pratinjau di iframe sandbox. Unduh berkas HTML untuk cadangan terpisah.
- **Xin Tools** dapat ditandai sebagai favorit setelah dibuka. Filter favorit bisa digabung dengan kategori dan pencarian. Kalkulator menyimpan 30 hasil terakhir selama halaman terbuka. Hasil terjemahan bisa diunduh sebagai TXT. Tiga studio generatif menyediakan contoh isian yang dapat diedit tanpa memanggil model.
- **Admin** bisa mengurutkan hasil filter berdasarkan nama, tanggal pendaftaran, atau waktu login terakhir. Jumlah hasil dihitung dari daftar yang berhasil dimuat.
- Prompt, favorit alat, dan versi kode memakai penyimpanan browser terpisah per akun dan per origin. Koleksi tamu dan prompt versi lama di browser yang sama tersedia melalui mode tamu. Data tidak disinkronkan ke server atau antar domain. Jangan simpan rahasia di perangkat bersama. Menghapus data situs bisa menghilangkan koleksi dan versi. Pindahkan prompt lewat Ekspor dan Impor jika berganti perangkat atau domain.

## Menjalankan aplikasi

Gunakan Node.js 22 atau 24 dan npm. Dari direktori utama jalankan

```sh
npm ci
npm run build
npm test
```

Untuk melihat antarmuka tanpa backend, jalankan `python3 -m http.server 8080 --directory dist`. Buka http://localhost:8080/ dan gunakan `/xen-city/` atau `/xen-drive/` pada server ini. Untuk fungsi API, URL tanpa garis miring dan header yang sama dengan hosting, gunakan Vercel Preview dari branch pengembangan atau `vercel dev` pada proyek Xen AI yang sudah ditautkan. Pastikan build dijalankan ulang setelah mengubah sumber. Folder `dist` dihasilkan otomatis.

`scripts/build.mjs` menyalin aset game, menggabungkan dan meminifikasi CSS serta JavaScript utama, dan membuat nama berkas berdasarkan isi. Berkas asli tetap tersedia untuk halaman lama yang mungkin masih ada di cache. Markdown, pembaca PDF, DOCX, arsip dan pembuat QR dimuat sesuai kebutuhan. Lisensi pustaka pembaca berkas ikut disalin saat build.

## Konfigurasi

Simpan seluruh kredensial **server** di environment Vercel. Jangan memasukkan nilainya ke Git, berkas HTML, URL atau laporan.

| Variabel | Peran |
| --- | --- |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Pemeriksaan sesi, harus sesuai dengan proyek publik SDK di halaman |
| `SUPABASE_SERVICE_ROLE_KEY` | Akses server untuk riwayat, penyimpanan yang diizinkan, statistik dan administrasi |
| `XIN_SUPER_ADMIN_EMAIL` | Akun pemilik dengan email terkonfirmasi |
| `XKIRO_API_KEY`, `XKIRO_BASE_URL`, `XKIRO_MODEL` | Prioritas chat di branch ini bila ketiganya tersedia. Lihat [konfigurasi XKiro](docs/xkiro-integration.md) |
| `GROQ_API_KEY` | Chat ketika XKiro tidak tersedia, terjemahan, transkripsi, Code Studio dan Web Builder |
| `GROQ_VISION_MODEL` | Opsional, pilih model gambar yang tersedia di akun Groq |
| `TOKENMURAH_API_KEY`, `CLAUDE_FALLBACK_MODEL` | Cadangan Claude melalui integrasi lama. Kunci mengaktifkan cadangan, nama model opsional |
| `POLLINATIONS_API_KEY` dan pengaturan model yang sudah ada | Image Studio dan Video Studio |

Google hanya ditampilkan saat konfigurasi Auth publik mengaktifkannya. Arahkan daftar URL kembali Auth ke origin yang diizinkan, termasuk host utama dengan `www`. Tautan pemulihan kembali ke halaman awal. Dokumen panjang dibatasi pada 25 halaman PDF dan 24.000 karakter per berkas. PDF pindai memerlukan gambar halaman. Video di chat memakai hingga tiga cuplikan per permintaan serta transkrip yang dapat diekstrak. Jangan menyamakan proses itu dengan analisis semua frame.

## Data dan izin

Proyek Supabase yang ditautkan sudah menerima `migrations/xen_activity_v5.sql` satu kali. Untuk instalasi baru, terapkan perubahan tersebut lewat mekanisme migrasi Supabase setelah tabel riwayat dan bucket privat tersedia. Jangan jalankan ulang pada proyek yang sudah memiliki tabel dan fungsi itu.

- Data lama, kunci sesi, folder lampiran per akun dan simpanan game tetap dipakai. Jurnal baru tidak mengubah baris lama.
- Tabel `xen_activity_v5` memakai RLS. Akses tabel dan fungsi ringkasan `xen_usage_v5()` dibatasi ke backend. Catatan chat hanya berisi waktu, jenis hasil dan penyedia. Tindakan admin yang berhasil mencatat jenis tindakan serta ID pelaku dan sasaran. Tidak ada isi pesan, token, data berkas atau alamat email di jurnal.
- Grafik menunjukkan tujuh hari kalender WIB sejak pencatatan aktif. Kolom login menghitung akun dengan login terakhir dalam 168 jam. Statistik akun mengikuti batas daftar 2.000 pengguna dan ditandai saat batas tercapai. Nilai yang tidak tersedia ditampilkan sebagai tanda pisah atau pemberitahuan.
- Tes Claude hanya berjalan dari panel pengaturan pemilik. Status koneksi diperoleh dari respons sungguhan. Mendapatkan jawaban uji dapat memakai kuota penyedia.
- Pembatasan permintaan berlaku per sesi, rute dan instans server. Distribusi lintas instans, kebijakan retensi jurnal dan pemantauan jangka panjang masih memerlukan pengaturan operasional tersendiri.
- Draf sementara dipisahkan per akun dan obrolan dalam tab. Keluar dari akun membersihkan draf tab. Pengaturan memori tidak mematikan penyimpanan riwayat. Konflik versi memberi opsi menyimpan salinan.

## Tes browser

Setelah build, gunakan Playwright di lingkungan pengujian. Contoh instalasi lokal tanpa mengubah lockfile proyek

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run test:browser
```

`CHROME_PATH` opsional menunjuk Chromium terpasang. `TEST_PDF` opsional menunjuk PDF uji dengan teks “Contoh teks”. Tes memulai server lokal dengan aturan rewrite dari `vercel.json`. Supabase SDK dijalankan di browser dengan respons jaringan simulasi. Tes tidak membuat akun sungguhan, mengirim email, membayar permintaan AI atau mengubah data anggota.

## Rilis dan pembatalan

1. Uji SHA terbaru di preview. Periksa login, pemulihan, chat, daftar riwayat, status admin, studio dan kedua game. Pastikan akses proyek dan izin rilis produksi sudah ada.
2. Periksa bahwa `main` masih sama dengan dasar perubahan. Jika sudah bergerak, gabungkan perubahan terbaru secara terpisah dan uji lagi. Jangan gunakan force push.
3. Setelah persetujuan rilis, terapkan commit teruji ke `main`. Tunggu Vercel READY dan cocokkan SHA, domain, berkas versi baru, serta rute game dan API.
4. Jika ada regresi, kembalikan alias produksi ke deployment terakhir yang sehat melalui Vercel Rollback. Setelah itu batalkan commit rilis di Git menggunakan revert. Untuk dua commit berurutan, batalkan yang terbaru dulu. Jalankan ulang tes dan verifikasi URL. Biarkan tabel jurnal tetap utuh. Kode lama tidak bergantung pada tabel tambahan ini.

Catatan pemeriksaan ada di [UPGRADE-5.md](UPGRADE-5.md).
