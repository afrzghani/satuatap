# Satu Atap

Nama kabupaten/kota dicocokkan secara lokal dengan poligon [geoBoundaries gbOpen IDN ADM2](https://www.geoboundaries.org/api/current/gbOpen/IDN/ADM2/) yang mewakili batas tahun 2020. Sumber: Badan Pusat Statistik, World Food Programme, dan OCHA ROAP. Geometri sederhana dikemas ulang sebagai JSON terkompresi. [Lisensi CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/). Ketelitian penamaan mengikuti batas dataset, terutama di pesisir dan wilayah pemekaran.

Satu Atap adalah aplikasi web untuk membantu keluarga di Indonesia menyepakati rencana ketika terpisah saat bencana. Keluarga dapat berlatih bersama, menyimpan kartu siaga di perangkat, dan membaca laporan geologi dari MAGMA Indonesia, PVMBG.

## Coba alur keluarga

1. Pilih **Latihan bersama**. Jawab pertanyaan “Kalau kita terpisah” secara bergantian, lalu bandingkan jawaban.
2. Sepakati titik kumpul, kontak penghubung, penjemputan, dan titik temu cadangan. Pilih **Coba ingat bersama** agar jawabannya tersembunyi. Ceritakan kembali kesepakatan secara bergantian, buka jawabannya, dan tandai **Sama** atau **Berbeda**. Setelah itu simpan hasilnya atau tandai untuk dibahas lagi.
3. Pilih **Buka kartu keluarga** untuk melihat kesepakatan, membagi tugas, atau meninjau checklist. Kartu dapat dibuka offline pada browser yang sama setelah aplikasi menyatakan siap.

Menu **Lokasi** membantu memilih rumah lewat pencarian alamat, peta, atau lokasi perangkat. **Paket rumah** menampilkan profil bahaya dan rekomendasi gunung api terdekat. **Pantau** menyediakan laporan kejadian dan klarifikasi PVMBG. Satu Atap bukan kanal peringatan resmi PVMBG.

## Menjalankan secara lokal

Gunakan Node.js 22.12 atau lebih baru (diuji dengan Node.js 24) dan npm. Dari direktori proyek, jalankan:

~~~sh
npm ci
npm run build
npm start
~~~

Buka [Satu Atap di localhost](http://127.0.0.1:5173/). Untuk pengembangan gunakan npm run dev. Jalankan npm test untuk menguji backend.

Fitur keluarga dapat dicoba tanpa akun atau kredensial MAGMA. Untuk data MAGMA yang memerlukan autentikasi, salin [.env.example](.env.example) menjadi berkas lokal bernama .env dan isi kredensial resmi di backend. Akses offline memerlukan build produksi pada localhost atau HTTPS. Pembaruan laporan memerlukan koneksi internet.

## Data dan teknologi

Rencana, kontak, dan catatan keluarga tersimpan di browser perangkat. Saat meminta profil rumah, koordinat pilihan diproses backend melalui MAGMA. Pencarian alamat menggunakan Photon dan OpenStreetMap. Pengguna dapat memeriksa pratinjau sebelum membagikan kartu.

Dibangun dengan React, Leaflet, Vite, dan Express. Codex digunakan dalam pengembangan. Sumber informasi kebencanaan: [MAGMA Indonesia](https://magma.esdm.go.id/) dan [panduan kesiapsiagaan keluarga BNPB](https://direktoripb.bnpb.go.id/produk/panduan-kesiapsiagaan-bencana-untuk-keluarga).
