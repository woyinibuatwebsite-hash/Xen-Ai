# XEN DRIVE — Ultimate Driving Simulator

**1.4 · Metro** · Game mengemudi multiplayer untuk browser Android dan PC. Sagara adalah pulau fiktif dengan jaringan jalan baru yang dibuat khusus untuk XEN DRIVE.

## Mainkan

- [Mainkan XEN DRIVE](https://xinai.my.id/xen-drive). Dari beranda XinAI, pilih kartu XEN DRIVE atau buka **Games** dan tekan **PLAY XEN DRIVE**. Tombol **Xen AI** di layar judul membawa pemain kembali.
- Dari ZIP, ekstrak semua file dan buka **Mainkan-Drive.html** di browser. Three.js, gambar, font, serta lisensi tertanam di dalam file. Jalur kembali ke situs Xen AI memerlukan internet.
- Untuk menjalankan versi sumber, buka terminal di folder yang berisi `xen-drive/`, lalu jalankan perintah di bawah. Kunjungi [alamat lokal](http://localhost:8000/xen-drive/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

File `xen-drive/index.html` memakai modul ES dan perlu disajikan lewat HTTP. Kalau ingin membuka langsung dari penyimpanan, gunakan file HTML mandiri dari ZIP. Sebagian pengelola file Android membatasi JavaScript di layar pratinjau. Pilih buka dengan browser atau gunakan versi web.

GPS kini menampilkan panah dan jarak menuju belokan berikutnya saat simpang mendekat. Panah berubah kuning saat hampir tiba di belokan. Sein yang dinyalakan manual akan mati sendiri setelah mobil berbelok searah minimal 45° dan kemudi diluruskan.

## Metro

- Di situs, tekan **Mulai berkendara** untuk bergabung ke Sagara secara otomatis. Lihat jumlah pemain melalui indikator **ONLINE** dan cari penanda hijau di peta. Setiap pemain perlu koneksi internet. Versi HTML mandiri berjalan tanpa multipemain dan panel admin.
- Coba **Rute Sinematik → Kota dari Kokpit**. Layar navigasi mengikuti posisi mobil. Spion tengah menampilkan kamera belakang pada kualitas 3D Medium dan High.
- Saat mengerem, berakselerasi atau berbelok, perhatikan gerak bodi terhadap roda. Jika mobil rusak setelah benturan, gunakan layanan bengkel untuk memulihkan kondisinya.
- Di pusat kota, perhatikan kereta yang melintas di jalan layang, pertokoan, marka dan pantulan lampu saat hujan. Foto di daftar rute diambil dari game. Pencahayaan saat bermain mengikuti jam perangkat.

## Perjalanan pertama

1. Tekan **Mulai berkendara**. Mobil awal adalah Vela S dengan 1.500 kredit. Gunakan mode otomatis untuk awal permainan.
2. Tekan bendera lalu pilih **Kerja taksi**. Ikuti garis biru pada minimap ke titik jemput kuning. Berhenti di kotak dan tekan **E** atau tombol interaksi. Ulangi di tujuan untuk menerima tarif dan XP.
3. Tekan minimap untuk memilih salah satu dari 16 lokasi atau ketuk jalan untuk tujuan bebas. Rute mengikuti jaringan jalan dan dihitung ulang saat berpindah ruas. Batalkan aktivitas lebih dulu jika ingin mengganti tujuan aktif.
4. Untuk latihan parkir, pilih **Parkir presisi**. Posisikan bagian tengah mobil di dalam garis biru, sejajarkan dengan panjang kotak, berhenti dan gunakan interaksi. Pindah ke lokasi parkir lain sebelum mengulang hadiah.
5. Buka **Jeda → Garasi** untuk membeli, memilih dan memodifikasi mobil. Cat, velg, neon dan spoiler gratis. Mesin, rem, kendali dan nitro punya tiga tingkat berbayar. Saldo dan hadiah memakai kredit dalam game.
6. Pilih SPBU atau bengkel di peta. Berhenti di kotak dan gunakan tombol interaksi untuk membayar layanan. Jika terjebak atau mogok, gunakan **Jeda → Derek gratis**. Derek membatalkan aktivitas dan memulihkan sebagian kondisi mobil.
7. Ketuk saldo untuk melihat XP, level, tujuh pencapaian dan rekor waktu.

## Road Trip

Buka [Rute Sinematik](https://xinai.my.id/xen-drive#rute) dari layar judul atau menu Jeda. Pilih salah satu gambar dari game untuk langsung mengendarai mobil pinjaman. Selesaikan aktivitas yang sedang berlangsung sebelum pindah. Saat bepergian, tombol bendera membuka daftar rute. Gunakan **Jeda → Kembali ke mobil sendiri** untuk meneruskan perjalanan sebelumnya.

| Rute | Mobil | Pengalaman |
| --- | --- | --- |
| Lintas Kala | Kilat R | Terowongan Kala dengan jalur lampu, rambu belokan dan gema |
| Danau Aurora | Aurora HX | Perbukitan, hutan musim gugur, danau dan aurora |
| Jalur Palma | Kilat R | Jalan pesisir, terowongan Samudra dan setir putar di HP |
| Drift Lentera | Renjana | Kamera bergerak, lampion, jalan layang dan skor drift tanpa batas waktu |
| Kota dari Kokpit | Renjana | Hujan, tetesan yang membiaskan cahaya, wiper dan panel instrumen |
| Badai Samudra | Bara RS | Lalu lintas dua arah, palem dan refleksi di jalan basah |

- Di HP, pilih **Pengaturan → Kemudi HP → Setir putar**. Putar jari di tepi setir atau seret dari tengah ke samping. Lepaskan untuk meluruskan roda. Gas dan kemudi bisa dipakai bersamaan.
- Mobil pinjaman, skor Drift Lentera, kondisi kendaraan dan suasana rute berlaku selama sesi itu. Koleksi, kredit dan rekor utama tetap tersimpan. Pengaturan grafis dan audio tetap mengikuti perubahan pemain. Pembelian, pekerjaan dan balapan tersedia setelah kembali ke mobil sendiri.
- Mode 3D menambahkan kamera sinematik dan asap ban yang tertinggal sepanjang lintasan. Resolusi dan efek disesuaikan dengan kualitas grafis. Setelan Medium dan High mengaktifkan efek lensa saat melaju dan pantulan aspal yang mengikuti kemiringan lokal jalan. Mode Lite memakai tampilan sederhana.
- Audio mesin sintetis berubah mengikuti jenis mobil, RPM dan beban. Gema terowongan, suara ban dan hujan mengikuti posisi serta kondisi jalan.

## Grand Tour

Siklus siang dan malam mengikuti jam setempat pada perangkat, termasuk saat memulai rute sinematik. Pilih **Cuaca → Otomatis** untuk kembali ke siklus cuaca. Pilihan **3D → Medium** dan **3D → High** mengaktifkan pantulan lokal pada cat mobil, pantulan aspal dan berkas lampu volumetrik. Di HP, putar layar mendatar untuk melihat bodi mobil dan kedua sisi jalan.

- Di **Garasi**, geser model 3D untuk memutar dan melihat perubahan cat, velg, sayap dan neon. Di **Dealer**, pakai panah untuk meninjau keenam mobil tanpa membeli. Mode ringan tetap memakai ilustrasi.
- Setiap model punya siluet, rumah lampu dan penempatan knalpot tersendiri. Kabin menampilkan jok di balik kaca berwarna. Tekan **C** dua kali dari kamera luar untuk melihat panel instrumen dan tangan yang mengikuti setir.
- Bodi memakai permukaan subdivisi B-spline, lengkungan roda terbuka, pelek logam, kaliper, rumah lampu, knalpot dan clearcoat. Mobil lalu lintas memakai model yang disederhanakan.
- Pusat Sagara memiliki podium toko, kanopi, fasad lengkung, menara berundak, balkon, halte dan deretan palem yang dirender dengan GPU instancing.
- Hujan dan percikan ban bergerak melalui vertex shader. Pendar lampu, etalase dan jendela mengikuti pencahayaan. Ketika **Low** aktif, jalan memakai material basah tanpa pass pantulan tambahan dan tanpa berkas volumetrik.

## Neon Coast

- **Drift Rush** ada di Aktivitas. Mulai di arena Teluk Nila. Capai 30 km/j, lalu tahan gas, belok dan rem tangan bersama. Jaga mobil tetap meluncur menyamping selama 90 detik untuk mengejar skor. Pengali naik tiap 2,5 detik sampai 5×. Tabrakan memutus kombo. Keluar arena membatalkan sesi. Minimal 50 poin untuk hadiah kredit dan XP, 1.000 untuk pencapaian Raja drift.
- **Kejar waktu** menampilkan mobil transparan mengikuti jalur rekor pribadi dari sesi yang selesai. Rekaman baru disimpan saat mencetak rekor dalam waktu kurang dari 999 detik. Rekor versi lama tetap ada. Pecahkan rekornya agar rekaman pertama tersimpan.
- **Jeda → Mode foto** menghentikan waktu. Geser untuk mengatur sudut, geser bilah zoom, lalu tekan **Simpan** untuk mengunduh JPG tanpa HUD. Gunakan kamera luar untuk mengitari mobil.
- **Dealer** memiliki enam mobil, termasuk Bara RS seharga 900 kredit dan Aurora HX seharga 5.950 kredit. Pilih warna neon di Garasi. Efek neon bawah mobil, asap, jejak ban dan panah di permukaan jalan tersedia di tampilan 3D.
- Atur sensitivitas kemudi, panah GPS dan lampu otomatis di Pengaturan. Lampu merespons malam, hujan dan terowongan. Kontrol manual bertahan sampai kondisi berubah jika mode otomatis dipakai.

## Kontrol

| Aksi | PC | Android |
| --- | --- | --- |
| Gas | W atau ↑ | Tahan GAS |
| Rem | S atau ↓ | Tahan REM |
| Belok | A dan D atau ← dan → | Tahan panah atau putar setir |
| Rem tangan | Spasi | Ikon rem dalam lingkaran |
| Nitro | Shift | Tahan kilat biru |
| Kamera luar, depan, kokpit, sinematik | C | Ikon kamera |
| Lihat sekitar | Seret mouse | Geser area jalan |
| Kembalikan pandangan | Klik ganda di jalan | Ketuk jalan dua kali |
| Interaksi | E | Ikon tangan atau tombol di dekat lokasi |
| Peta | M | Minimap |
| Aktivitas | B | Bendera kotak-kotak |
| Jeda atau kembali | Esc | Ikon jeda atau panah kembali |
| Lampu depan | L | Ikon lampu |
| Sein kiri dan kanan | Z dan X | Panah kecil kuning |
| Klakson | Tahan H | Tahan ikon klakson |
| Turun dan naik gigi manual | Q dan F | Tombol − dan + |

Di mode otomatis, tahan rem sampai berhenti untuk mundur. Di mode manual, berhenti di gigi 1 lalu turun ke R dan tekan gas. Berhenti lagi sebelum menaikkan gigi ke 1. Lepas nitro untuk mengisi ulang. Di HP, orientasi mendatar memberi ruang pandang lebih luas. Aktifkan tombol sentuh di pengaturan bila browser mendeteksi perangkat sebagai PC.

## Dunia dan aktivitas

Ada 49 ruas, 29 simpul dan sekitar 20,71 km jalan berdasarkan panjang garis tengah di bidang horizontal. Pusat Sagara memiliki simpang bersinyal dan menara kembar. Tol Samudra menghubungkan jembatan, jalur layang dan terowongan. Puncak Kala punya observatorium dan tikungan pegunungan. Pesisir Timur melewati pantai dan pelabuhan. Bukit Amerta memiliki perumahan dan menara air. Dua jembatan dari Pesisir Timur menuju Teluk Nila, dengan bianglala, arena drift, Marina Nila, Pit Nila dan sirkuit di atas laut.

| Balapan | Panjang | Batas waktu |
| --- | ---: | ---: |
| Sagara Ring | 1,92 km | 1 menit 45 detik |
| Lintas Teluk | 2,43 km | 2 menit 6 detik |
| Kala Endurance | 7,18 km | 5 menit 54 detik |
| Nila Circuit | 2,19 km | 1 menit 55 detik |

Mulai balapan dari menu aktivitas. Lewati gerbang biru sesuai urutan untuk melawan waktu atau satu rival NPC. Rival bersifat nonkontak. Lalu lintas umum di sepanjang lintasan dikurangi selama lomba. Gunakan menu aktivitas untuk membatalkan atau kembali menjelajah.

## Grafis, progres dan batas Alpha

- Render utama menggunakan Three.js WebGL 2 dengan material PBR, peta pantulan lingkungan buatan, shader langit dan laut, siklus waktu, lampu dan cuaca. Mode Medium dan High mengaktifkan peta bayangan. Low mengurangi resolusi serta jarak gambar dan memakai bayangan kontak sederhana. Detail bangunan dimuat dan dilepas menurut jarak. Resolusi 3D ikut menyesuaikan beban.
- Jika perangkat lambat, pilih **Pengaturan → Grafis → Low**. Pilihan **Tampilan → Lite** menggunakan Canvas 2D berperspektif dengan detail visual lebih sederhana. Mode ini juga aktif otomatis bila WebGL 2 tidak tersedia. Simulasi, peta, kendaraan, dan progres tetap sama.
- Tampilan 3D memakai model prosedural bergaya semi-realistis. Ilustrasi sampul merupakan karya promosi terpisah. Pantulan lingkungan diperbarui bertahap. Pantulan planar mengikuti permukaan jalan di dekat mobil. Kendaraan memakai model kemudi, suspensi dan kerusakan sederhana. Area berkendara dibatasi jalan dan kantong layanan. Pejalan kaki bersifat dekoratif. Penjemputan penumpang memakai interaksi di titik layanan. Interior memakai satu desain kokpit bersama. Posisi dan tampilan mobil pemain lain diperbarui lewat jaringan. Cuaca, waktu lokal, kendaraan NPC, misi dan simpanan masing-masing pemain berjalan di perangkat sendiri.
- Progres disimpan otomatis di `localStorage` pada kunci `xen-drive.sagara.v1`. Penyimpanan mencakup mobil, pembelian, kondisi, kredit, statistik, rekor dan pengaturan. Misi aktif dan koordinat kendaraan dimulai kembali sesudah halaman dimuat ulang. Penyimpanan terpisah menurut browser dan alamat situs. Mode privat, penghapusan data situs, serta kebijakan penyimpanan file lokal dapat membatasi penyimpanan.

## Struktur dan pengembangan

| Bagian | Tanggung jawab |
| --- | --- |
| `index.html`, `style.css` | Layar judul, HUD dan kontrol responsif |
| `src/network.js` | Kurva jalan, elevasi, sinyal, fasilitas, indeks spasial dan GPS Dijkstra |
| `src/drive.js`, `src/suspension.js` | Fisika, AI kendaraan, progres, layanan, misi dan balapan |
| `src/geo.js`, `world.js`, `nila.js`, `people.js` | Geometri gabungan per area, lingkungan dan pejalan kaki |
| `src/multiplayer.js`, `convoy.js`, `sdk.js`, `owner.js` | Koneksi ke Sagara, interpolasi posisi pemain lain dan akses admin situs |
| `src/coachwork.js`, `bodywork.js`, `optics.js`, `cabin.js` | Bodi, penyok, lampu, navigasi kabin dan spion |
| `src/motor.js`, `view.js`, `effects.js`, `lens.js`, `lite.js` | Mobil, interior, kamera, pencahayaan dan tampilan ringan |
| `src/main.js`, `controls.js` | Siklus permainan, penyimpanan, input dan audio sintetis |
| `src/hud.js`, `map.js`, `panels.js`, `icons.js` | Instrumen, menu, navigasi dan ikon SVG |
| `src/architecture.js`, `src/boulevard.js`, `src/district.js`, `src/pavement.js`, `src/highland.js` | Gedung, pertokoan dan objek jalan |
| `src/surface.js`, `src/reflections.js`, `src/weather.js` | Subdivisi, pantulan, cahaya dan partikel |
| `tests/drive.test.mjs`, `tests/surface.test.mjs` | Tes logika dan perjalanan otomatis di setiap lintasan |
| `build.mjs` | Ekspor satu HTML mandiri |

Dari dalam folder `xen-drive`, jalankan tes dengan Node.js 22 atau lebih baru.

```sh
npm test
```

Ekspor mandiri opsional memakai esbuild. Hasilnya berada satu folder di atas folder proyek. Pemakaian web biasa cukup dengan server statis.

```sh
npm install
npm run offline
```

Tes logika mencakup enam rute sinematik, pemulihan progres setelah peminjaman, dua terowongan, konektivitas, 240 rute antarlokasi, tabrakan, lampu, misi, pembelian, Drift Rush, pemulihan simpanan 1.0, uji kemudi otomatis dan rekaman pada empat lintasan. Tes tampilan dijalankan terpisah di Chromium dengan SwiftShader dan emulasi sentuh. Kinerja HP Android fisik belum diukur.

## Aset dan integrasi

- `src/three.js` memuat bagian Three.js r180 yang dipakai game. Jalankan `npm run renderer` di direktori game untuk membuat ulang modul. Lisensi MIT disertakan di `licenses/three.txt`.
- Anton dan Manrope disimpan lokal beserta lisensi di `licenses/anton.txt` dan `licenses/manrope.txt`.
- Model kendaraan, bentuk kota, tekstur jalan, ikon, lingkungan dan audio dibuat secara prosedural atau digambar dengan kode untuk proyek ini. Sampul `assets/cover.webp` serta tekstur etalase `assets/arcade.webp` dan `assets/district.webp` dibuat dengan bantuan generasi gambar untuk XEN DRIVE. Gambar `assets/fleet.webp` memuat tampak depan dan belakang enam model 3D game dalam delapan warna untuk mode Lite.
- Integrasi situs memakai kartu di beranda dan Games. Situs induk melayani `/xen-drive` dan `/xen-drive/`. Untuk memasang di jalur berbeda, sesuaikan `<base href="/xen-drive/">` di index.html. ZIP berisi sumber XEN DRIVE dan versi mandiri. File utama Xen AI dan XEN CITY tetap berada di repositori induk.

