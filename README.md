# WebGIS NPGT Kabupaten Lombok Barat 2026

Peta web (Leaflet + Plotly) dari geodatabase NPGT Kabupaten Lombok Barat 2026, berisi 11 peta tematik NPGT dan 1 peta analisis raster:
Administrasi, Penggunaan Tanah Lama, Penggunaan Tanah Baru, Perubahan Penggunaan Tanah, Gambaran Umum
Penguasaan Tanah, RTRW, Kesesuaian Penggunaan Tanah terhadap RTRW, Ketersediaan Tanah, Potensi Pertanian
Pangan, Potensi Sektor Lain, dan Potensi Cadangan Karbon, ditambah Kerentanan Konversi Sawah (Kecamatan Labuapi).

## Fitur interaktif
- Kartu peta tematik, filter kecamatan (peta diperbesar, grafik dan angka dihitung ulang)
- Legenda dan grafik bisa diklik untuk menyorot kelas di peta
- Mode geser (swipe) penggunaan tanah lama vs baru
- Tooltip saat kursor di atas poligon, popup atribut dengan satuan, koordinat kursor, tombol tampilan awal
- Peta dasar: Carto, OpenStreetMap, Google Satellite, Google Hybrid, Esri World Imagery

## Isi folder
- `index.html`: halaman utama
- `css/style.css`: tampilan
- `js/config.js`: daftar peta, warna simbologi, isi popup
- `js/app.js`: peta Leaflet, kontrol layer, legenda, popup
- `js/charts.js`: grafik Plotly per peta
- `data/*.js`: layer dalam format TopoJSON (dimuat saat peta dipilih); statistik grafik dihitung di browser dari atribut LUASHA
- `lib/`: Leaflet 1.9.4, topojson-client 3.1.0, Plotly 2.35.2 (lokal, tanpa CDN)

## Pengolahan data
1. Sumber: `_25_AR_DJPA_NPGT.gdb` dan shapefile A, G, Q, GQ, O, KSPOLA, V (CRS World Cylindrical Equal Area).
2. Poligon digabung (dissolve) per kelas dan per kecamatan.
3. Simplifikasi topologi (coverage simplify, toleransi 8 m), reproyeksi ke WGS 84 (EPSG:4326).
4. Ekspor ke TopoJSON (kuantisasi 1e5, sekitar 1 m).
5. Luas pada popup dan grafik dijumlah dari atribut `LUASHA` data asli (bukan dari geometri yang disederhanakan).

## Analisis raster: Kerentanan Konversi Sawah (Kec. Labuapi)
1. Input: klasifikasi sawah/pemukiman 2019 dan 2025 (raster 20 m, EPSG:32750; 0 = pemukiman, 1 = pertanian).
2. Empat parameter diturunkan dan direklasifikasi ke skor 1–5 (5 = paling rentan):
   P1 jarak ke pemukiman 2025, P2 kepadatan pemukiman radius 500 m, P3 jarak ke sawah yang berubah
   menjadi pemukiman 2019–2025, P4 luas petak sawah.
3. Weighted overlay: `0,35·P1 + 0,25·P2 + 0,25·P3 + 0,15·P4` pada piksel sawah 2025, lalu dibagi lima kelas
   (< 1,8; 1,8–2,6; 2,6–3,4; 3,4–4,2; > 4,2).
4. Raster kelas dipoligonkan (8-konektivitas), skor rata-rata tiap parameter dihitung per poligon (statistik zonal),
   dipotong dengan batas Kecamatan Labuapi, lalu diekspor ke SHP dan TopoJSON (`data/kerentanan.js`).
5. SHP (EPSG:32750) tersedia di `unduh/Kerentanan_Konversi_Sawah_Labuapi.zip`.

## Publikasi di GitHub Pages
1. Buat repositori baru di GitHub, misalnya `fp-sig`.
2. Unggah **isi** folder ini (index.html berada di root repositori): *Add file → Upload files*,
   seret semua file dan folder, lalu *Commit changes*.
3. Buka *Settings → Pages*, pada *Build and deployment* pilih *Deploy from a branch*, branch `main`, folder `/ (root)`, lalu *Save*.
4. Setelah 1–2 menit, peta tersedia di `https://<username>.github.io/fp-sig/`.

Halaman juga bisa dibuka langsung dengan klik dua kali `index.html` (peta dasar butuh internet).
