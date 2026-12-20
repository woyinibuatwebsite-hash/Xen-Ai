# XEN CITY: NEW ERA

**Alpha 1.1** adalah game jelajah kota 3D untuk satu pemain. Di Teluk Aruna, kamu mulai di Jl. Samudra dengan Rp50.000, mobil sport dan motor. Semua model, jalan, tekstur prosedural, suara sintetis dan animasi berjalan di browser. Tidak perlu akun atau kunci API.

## Langsung main

Di [Xen AI](https://www.xinai.my.id/#games), pilih **Games → Main sekarang**. Akses langsung juga tersedia di kartu XEN CITY di bawah Studio kreatif. Untuk kembali dari game, tekan **Jeda → Kembali ke Xen AI**. Tautan kembali tersedia pada versi web di jalur /xen-city/.

Kalau kamu mengunduh paket ZIP rilis, ekstrak semua isinya. Buka **Mainkan.html** di sebelah folder **xen-city** dengan browser yang mendukung WebGL 2. File itu sudah berisi semua aset. Di Android, pilih browser saat membuka file unduhan. Kalau aplikasi pengelola berkas hanya menampilkan teks atau memblokir JavaScript, pakai versi yang disajikan lewat HTTP. Posisi mendatar memudahkan kontrol dua jempol.

Untuk menjalankan kode sumber, buka terminal di folder yang berisi README ini. Dengan Python 3, jalankan

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Buka [game lokal](http://127.0.0.1:8080/) di browser komputer. Bila situs menyajikan seluruh repo dari direktori utamanya, alamat game berada di jalur `/xen-city/`. Folder ini berdiri sendiri. Halaman utama dan API Xen AI tidak diperlukan. Kode sumber menggunakan modul ES, sehingga perlu server HTTP saat membuka `index.html`.

## Lima menit pertama

1. Tekan **Mulai Main**. Kamu akan melihat mobil di kiri dan motor di kanan. Mendekatlah sampai tombol untuk kendaraan yang kamu mau muncul.
2. Ikuti berlian oranye ke Kopi Ombak untuk mengambil pesanan. Dekati dermaga sampai hadiah Rp65.000 masuk. Misi juga bisa diselesaikan sambil jalan kaki.
3. Ketuk judul misi untuk memilih pekerjaan berikutnya. Ada delapan misi yang bisa diulang. Pilihan **Jelajah bebas** menghentikan misi aktif.
4. Ketuk minimap untuk memasang pin atau pilih tempat dari daftar. GPS menampilkan rute jalan. Angka di atas tujuan adalah jarak lurus. Hapus pin manual atau capai tujuan untuk melihat rute misi lagi.
5. Di seberang tempat awal, turun dari kendaraan lalu dekati rumah untuk mengatur waktu istirahat. Di garasi, pilih mobil atau motor. Mengetuk warna baru langsung memakai Rp25.000 dari saldo game. Panggil kendaraan untuk mengembalikannya ke tempat parkir awal.

## Yang baru di Alpha 1.1

Buka **Aktivitas** melalui tombol bintang di sebelah saldo, menu Jeda atau tombol B.

- **Balapan waktu** punya tiga trek. Mulai dari Sprint Samudra, pilih kendaraan, lalu lewati gerbang biru. Ikuti penunjuk arah ke gerbang berikutnya. Waktu hanya berjalan saat permainan aktif. Medali emas dan perak menambah hadiah. Rekor terbaik dicatat untuk setiap trek. Misi yang sedang berjalan akan dilanjutkan setelah balapan.
- **Misi kota** kini mencakup Taksi senja khusus mobil, Kurir roda dua khusus motor, Festival keliling, serta Kartu pos Aruna. Untuk misi foto, ikuti GPS sampai tombol Foto muncul. Tekan ikon kamera di dekat tujuan untuk mengambil gambar. Game memeriksa lokasi dan tombol rana. Komposisi foto bebas.
- **Mode foto** menghentikan simulasi. Geser untuk mengatur sudut, gunakan tombol + dan − untuk jarak, lalu tekan rana untuk mengunduh JPG tanpa HUD. Hasil unduhan mengikuti izin browser.
- **Bianglala** dapat dinaiki dengan berjalan kaki ke penandanya di pantai. Satu putaran memakan 42 detik waktu simulasi. Geser pandangan, ambil foto dari atas atau turun lebih awal. Dalam mode 2D, peta menjauh mengikuti ketinggian kabin.
- **Jelajah** membuka perjalanan cepat gratis ke lokasi yang pernah dikunjungi. Turun dari kendaraan dan akhiri balapan sebelum berpindah. Kendaraan tetap di lokasi terakhir. Untuk melacak koin X, pilih **Lacak koin X terdekat**. Setiap koin memberi Rp10.000 dan koleksi lengkap 12 koin memberi bonus Rp100.000.
- **Level dan jaket** menggunakan XP dari misi, balapan, kunjungan pertama ke lokasi, dan koin. Tiap 200 XP menaikkan satu level. Enam pilihan jaket terbuka bertahap sampai level 5.
- **Garasi** menyediakan tiga tahap upgrade untuk mesin, handling dan nitro di tiap kendaraan. Biaya per tahap Rp40.000, Rp80.000, dan Rp145.000. Menekan pilihan akan langsung membeli peningkatan menggunakan saldo permainan. Nitro otomatis terisi kembali saat tombolnya dilepas selama berkendara. Nitro tidak aktif di pasir.
- **Pencahayaan kendaraan** mencakup sorot lampu depan otomatis saat malam dan lampu rem. Roda pemain berputar dan roda depan mengikuti kemudi dalam mode 3D.

## Kontrol

| Aksi | PC | Android |
| --- | --- | --- |
| Jalan dan lari | WASD atau panah, tahan Shift untuk lari | Joystick kiri, dorong sampai tepi atau tahan ikon lari |
| Lihat sekeliling | Tahan dan seret mouse, gulir untuk jarak | Geser bagian kosong layar |
| Lompat | Spasi | Ikon panah atas |
| Interaksi dan naik turun | E atau F | Tombol aksi saat dekat |
| Gas dan setir | W, A dan D | Pedal kanan dan panah kiri atau kanan |
| Rem dan mundur | Tahan S | Tahan pedal rem |
| Rem tangan | Spasi | Tombol P |
| Peta dan misi | M dan J | Ketuk minimap dan judul misi |
| Nitro | Tahan Shift saat berkendara | Tahan N₂O |
| Aktivitas | B | Bintang di sebelah saldo |
| Mode foto | C | Aktivitas → Mode foto |
| Jarak kamera | V | Aktivitas → Jarak kamera |
| Jeda | Esc atau P | Tombol jeda di kanan atas |

Berhenti dulu untuk turun. Jika tersangkut, buka **Jeda → Kembali ke titik awal**. Tindakan ini juga memulangkan kedua kendaraan.

## Pengaturan dan penyimpanan

- Jika WebGL 2 tidak tersedia atau koneksi grafis terputus, game memakai tampilan 2D dari atas. Misi, GPS, kendaraan, dan saldo tetap memakai simulasi yang sama. Muat ulang game pada perangkat yang mendukung WebGL 2 untuk kembali ke tampilan 3D.
- **Low** menurunkan resolusi, memperpendek jarak gambar, dan memakai bayangan kontak. **Medium** dan **High** menambahkan bayangan dinamis masing-masing 1024 dan 2048 piksel. Resolusi gambar menyesuaikan beban saat bermain. Mulai dengan Medium di HP dan gunakan Low jika gerakan tersendat.
- Waktu berjalan selama permainan. Cuaca otomatis mengikuti jam kota. Cerah, berawan, dan hujan juga bisa dipilih langsung di Pengaturan.
- Saldo, cat, kemajuan misi, jumlah misi selesai, jam kota, cuaca, suara, pengaturan sentuh, dan kualitas grafis tersimpan melalui `localStorage` dengan kunci `xencity.aruna.alpha1`. XP, jaket, lokasi yang dibuka, koin, rekor dan modifikasi juga tersimpan di perangkat ini. Simpanan lama menerima 80 XP untuk tiap misi yang sudah selesai. Posisi, balapan yang belum selesai dan pin manual dimulai ulang saat halaman dimuat ulang. Penyimpanan bergantung pada izin dan alamat halaman. Versi unduhan dan web memiliki penyimpanan masing-masing.

## Batas Alpha 1.1

Peta memiliki 30 blok dengan dua belas tujuan GPS. Karakter dan kendaraan dibentuk dengan geometri prosedural. Ilustrasi pembuka terpisah dari grafis 3D saat bermain. Rumah dan garasi menggunakan menu interaktif di lokasi. Bangunan lainnya berfungsi sebagai eksterior. Lalu lintas mengikuti jalur tetap. Pejalan kaki bersifat dekoratif. Ada tabrakan dengan bangunan, kendaraan dan benda utama, dengan pendekatan sederhana untuk bentuk kendaraan. Beberapa properti pantai dapat dilewati. Versi ini tidak memiliki multiplayer atau sinkronisasi cloud.

## Pengembangan dan pengujian

| Berkas | Fungsi |
| --- | --- |
| `src/main.js` dan `src/panels.js` | Menu, kamera foto, penyimpanan, waktu dan loop game |
| `src/activities.js` | Balapan, level, koin, rekor dan modifikasi |
| `src/landmarks.js` | Bianglala, mercusuar, lampu depan, koin, gerbang dan efek nitro |
| `src/map.js` | Titik tujuan, misi, rute, dan tabrakan |
| `src/mesh.js` | Pembuatan dan penggabungan geometri |
| `src/city.js` | Blok, bangunan, vegetasi, permukaan dan garis pantai |
| `src/sky.js` | Shader langit, laut, hujan, kabut dan pencahayaan |
| `src/people.js` dan `src/vehicles.js` | Model, animasi dan warna kendaraan |
| `src/simulation.js` | Gerak, lalu lintas, kamera, GPS, interaksi dan hadiah |
| `src/hud.js`, `src/icons.js` dan `src/controls.js` | Antarmuka, peta, input dan audio |
| `src/lite.js` | Tampilan alternatif Canvas 2D dari atas |
| `src/three.js` | Build ES lokal Three.js r180 dengan ekspor yang digunakan game |

Setelah menyalakan server lokal, buka [tes permainan](http://127.0.0.1:8080/tests/check.html). Tes memakai simulasi yang sama dengan game dan tidak mengubah simpanan pemain. Misi pertama berjalan melalui input gerak. Tes lain memakai titik tujuan untuk memeriksa pemicu misi, hadiah, perlombaan, pembelian, koin, penyimpanan dan bianglala. Untuk pemeriksaan manual, uji kemudi dan gas bersamaan, coba putar layar saat berkendara, lalu jeda, ubah kualitas dan muat ulang untuk memeriksa penyimpanan.

### Ekspor HTML mandiri

File siap main sudah disertakan di ZIP. Jika ingin membuat salinan baru sesudah mengedit kode, jalankan perintah berikut di direktori game dengan Node.js dan npm. Ekspor menulis ulang `../Mainkan.html`.

```sh
npm install --no-save --no-package-lock esbuild@0.25.12
node build.mjs
```

## Aset

Model 3D, animasi, ikon, suara dan tekstur prosedural dibuat untuk proyek ini. Ilustrasi menu Aruna dibuat khusus untuk game menggunakan generator gambar OpenAI. Three.js 0.180.0 berlisensi MIT. Font Anton dan Manrope berlisensi SIL Open Font License. Naskah lisensi ada di folder `licenses/` dan tertanam dalam ekspor HTML.
