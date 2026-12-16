// Konfigurasi peta tematik NPGT Kabupaten Lombok Barat 2026
// Warna diambil dari legenda peta PDF resmi (disederhanakan menjadi warna isi solid).
var LUAS_KAB = 92320.3; // ha, jumlah LUASHA layer administrasi

var PT_COLORS = {
  "Bencah": "#d9eebf", "Emplasmen Sementara": "#f4a3a3", "Emplasmen Tetap": "#ee7f7f",
  "Hutan Belukar": "#3fbf3f", "Hutan Lebat": "#1f8f1f", "Hutan Rawa": "#5fa88a",
  "Hutan Sejenis Alami": "#86d46f", "Jalan": "#e31a1c", "Kampung Jarang": "#ffc4c4",
  "Kampung Padat": "#ff8a80", "Kebun Campuran Sudah Produksi": "#ffc83d", "Kolam": "#9ecbff",
  "Komplek Olahraga": "#a5d6a7", "Kuburan Nyata": "#f6b6cf", "Land Clearing": "#cdd6c2",
  "Lapangan Olahraga": "#b9dc9c", "Padang Golf": "#c5e1a5", "Padang Rumput": "#cbc28a",
  "Pelabuhan": "#e0b92a", "Penggunaan Tanah Lainnya": "#cfd6cb",
  "Perkebunan Besar Sudah Produksi": "#f5f07a", "Pertambangan Terbuka": "#8484c4",
  "Pertambangan Tertutup": "#55559a", "Perumahan Jarang": "#ff9e9e", "Perumahan Padat": "#f26464",
  "Rawa": "#6bbfae", "Sawah Irigasi Non-Teknis": "#e3ee96", "Sawah Irigasi Teknis": "#c3ee4c",
  "Sawah Tadah Hujan": "#a9d65e", "Semak": "#d4c48c", "Situ": "#14c8ff", "Sungai": "#8fd3f5",
  "Taman": "#9edb9e", "Tambak": "#79d0de", "Tanah Industri dan Pergudangan": "#7b4f8c",
  "Tanah Jasa": "#ffee00", "Tanah Perkantoran dan Perdagangan": "#a01818",
  "Tanah Permukiman": "#ff7b7b", "Tanah Tandus": "#b0b0b0", "Tegalan/Ladang": "#d9a3c4",
  "Waduk/Bendungan": "#00e5e5"
};

var THEMES = {
  administrasi: {
    title: "Peta Administrasi", field: "WADMKC", legendTitle: "Kecamatan",
    colors: {
      "Batu Layar": "#559e5f", "Gerung": "#f2ef5c", "Gunungsari": "#ec5ce8", "Kediri": "#5ce86a",
      "Kuripan": "#4f66c0", "Labuapi": "#f06060", "Lembar": "#8ae6f0", "Lingsar": "#8a6d35",
      "Narmada": "#c983b8", "Sekotong": "#3e7a82"
    },
    popup: [["Kabupaten", "WADMKK"], ["Luas kecamatan", "LUASHA", "ha"]],
    note: "Luas wilayah per kecamatan berdasarkan atribut LUASHA."
  },
  pt_lama: {
    title: "Penggunaan Tanah Lama", field: "GNAME25", legendTitle: "Penggunaan tanah (lama)",
    colors: PT_COLORS,
    popup: [["Kelompok", "GREKLAS"], ["Kecamatan", "WADMKC"], ["Luas kelas di kecamatan ini", "LUASHA", "ha"]],
    note: "Data penggunaan tanah lama (G)."
  },
  pt_baru: {
    title: "Penggunaan Tanah Baru", field: "QNAME25", legendTitle: "Penggunaan tanah (baru)",
    colors: PT_COLORS,
    popup: [["Kelompok", "QREKLAS"], ["Kecamatan", "WADMKC"], ["Luas kelas di kecamatan ini", "LUASHA", "ha"]],
    note: "Data penggunaan tanah baru (Q), tahun 2026."
  },
  perubahan: {
    title: "Perubahan Penggunaan Tanah", field: "GQREKLAS", legendTitle: "Status perubahan",
    colors: { "Berubah": "#f57c1f", "Tidak Berubah": "#f3f3f3" },
    popupTitle: function (p) { return p.GNAME25 + " → " + p.QNAME25; },
    popup: [["Status", "GQREKLAS"], ["Penggunaan lama", "GNAME25"], ["Penggunaan baru", "QNAME25"],
            ["Kecamatan", "WADMKC"], ["Luas", "LUASHA", "ha"]],
    note: "Hasil tumpang susun penggunaan tanah lama dan baru (GQ)."
  },
  penguasaan: {
    title: "Gambaran Umum Penguasaan Tanah", field: "ONAME", legendTitle: "Penguasaan tanah",
    colors: {
      "Hak Guna Banguna (HGB) – Pergudangan": "#7e57c2",
      "Hak Guna Bangunan (HGB) - Perumahan": "#d32f2f",
      "Hak Guna Bangunan (HGB) – Jasa": "#5c6bc0",
      "Hak Milik (HM)/ Hak Guna Banguna (HGB)/ Hak Pakai (HP) - Perorangan/Badan Hukum": "#f2a3a3",
      "Hak Pakai (HP) - Instansi pemerintah": "#12b08a",
      "Hak Pengelolaan/HPL": "#4fd0c0",
      "Tanah Milik Wakaf": "#1e73be",
      "Tanah Negara (TN) - Dikuasai Badan Hukum dan/atau Perorangan": "#a5162a",
      "Tanah belum terdaftar Badan Hukum dan/atau Perorangan": "#fbf6e9",
      "Tanah belum terdaftar dan terpetakan": "#d9d9d9"
    },
    popup: [["Kecamatan", "WADMKC"], ["Luas kelas di kecamatan ini", "LUASHA", "ha"]],
    note: "Dalam PDF sebagian kelas memakai arsiran; di web disederhanakan jadi warna isi."
  },
  rtrw: {
    title: "RTRW (Pola Ruang)", field: "NAMOBJ", legendTitle: "Pola ruang RTRW",
    colors: {
      "Kawasan Hutan Bakau": "#9b3a3a", "Kawasan Hutan Konservasi": "#f55cb5",
      "Kawasan Hutan Lindung": "#f4a8d6", "Kawasan Hutan Produksi": "#c49a48",
      "Kawasan Hutan Produksi Terbatas": "#5aa8c0", "Kawasan Industri": "#7a3d78",
      "Kawasan Pariwisata": "#49b849", "Kawasan Perkebunan": "#3d4f7c",
      "Kawasan Permukiman": "#ffff33", "Kawasan Pertahanan & Keamanan": "#a050d8",
      "Kawasan Pertanian": "#8fe0b0", "Kawasan Pertanian Lahan Kering": "#d4f070"
    },
    popup: [["Kecamatan", "WADMKC"], ["Luas kawasan di kecamatan ini", "LUASHA", "ha"]],
    note: "Pola ruang dari atribut NAMOBJ (layer KSPOLA)."
  },
  kesesuaian: {
    title: "Kesesuaian Penggunaan Tanah terhadap RTRW", field: "KSPOLA", legendTitle: "Kesesuaian",
    colors: { "Sesuai": "#8fc965", "Mendukung": "#ffe14d", "Tidak Sesuai": "#e53935" },
    popup: [["Pola ruang RTRW", "NAMOBJ"], ["Kecamatan", "WADMKC"], ["Luas", "LUASHA", "ha"]],
    note: "Penggunaan tanah baru dibandingkan dengan pola ruang RTRW."
  },
  ketersediaan: {
    title: "Ketersediaan Tanah", field: "VNAME", legendTitle: "Ketersediaan",
    colors: { "Tersedia": "#9be22e", "Tidak Tersedia": "#ff3b3b", "No Data": "#cfcfcf" },
    popup: [["Fungsi kawasan", "FKWS"], ["Kecamatan", "WADMKC"], ["Luas", "LUASHA", "ha"]],
    note: "\"No Data\" = tanah belum terdaftar dan terpetakan (tidak ditampilkan di PDF)."
  },
  pangan: {
    title: "Potensi Pertanian Pangan", field: "V_ARAHAN", legendTitle: "Arahan",
    colors: {
      "Tersedia untuk Kawasan Pertanian sesuai tata ruang": "#f0ad5c",
      "Tersedia untuk Kawasan Pertanian dalam rangka optimalisasi pengunaan tanah": "#ee66dd",
      "Tersedia untuk Kawasan Pertanian Lahan Kering dalam rangka optimalisasi pengunaan tanah": "#4f6a80",
      "Tersedia untuk Kawasan Pertanian Lahan Kering sesuai tata ruang": "#7af06a"
    },
    popup: [["Kecamatan", "WADMKC"], ["Luas", "LUASHA", "ha"]],
    note: "Bagian tanah tersedia yang diarahkan untuk kawasan pertanian (kelas sesuai legenda PDF)."
  },
  sektor_lain: {
    title: "Potensi Sektor Lain", field: "V_ARAHAN", legendTitle: "Arahan",
    colors: {
      "Tersedia untuk Kawasan Hutan Produksi Terbatas sesuai tata ruang": "#4a9a66",
      "Tersedia untuk Kawasan Hutan Produksi sesuai tata ruang": "#9a5cf0",
      "Tersedia untuk Kawasan Industri sesuai tata ruang": "#c0504a",
      "Tersedia untuk Kawasan Pariwisata sesuai tata ruang": "#4a76b0",
      "Tersedia untuk Kawasan Perkebunan sesuai tata ruang": "#e8dc4c",
      "Tersedia untuk Kawasan Permukiman sesuai tata ruang": "#e57fb7"
    },
    popup: [["Kecamatan", "WADMKC"], ["Luas", "LUASHA", "ha"]],
    note: "Tanah tersedia sesuai tata ruang untuk sektor non-pertanian (kelas sesuai legenda PDF)."
  },
  karbon: {
    title: "Potensi Cadangan Karbon", field: "Kdgn_C_Q", legendTitle: "Kerapatan karbon (ton C/ha)",
    graduated: [
      [0, "#f2f0ff", "0"], [4, "#d6d0fb", "2 – 4"], [10, "#b3a8f6", "10"], [30, "#8f80f0", "30"],
      [63, "#6b55e8", "63"], [96.35, "#3f2bdc", "96,35"], [999, "#0a00c8", "132,99"]
    ],
    popupTitle: function (p) { return p.Std_C_Q; },
    popup: [["Kerapatan karbon", "Kdgn_C_Q", "ton C/ha"], ["Cadangan karbon", "Ton_C_Q", "ton C"],
            ["Kecamatan", "WADMKC"], ["Luas", "LUASHA", "ha"]],
    note: "Peta PDF mewarnai total ton C per poligon; di web diwarnai kerapatan (ton C/ha) agar " +
          "tidak bias ukuran poligon. Total ton C tetap ada di popup dan grafik."
  },
  kerentanan: {
    title: "Kerentanan Konversi Sawah (Kec. Labuapi)", field: "KELAS", legendTitle: "Kerentanan konversi sawah",
    colors: { "Sangat Rendah": "#1a9850", "Rendah": "#a6d96a", "Sedang": "#fee08b",
              "Tinggi": "#fc8d59", "Sangat Tinggi": "#d73027" },
    focus: true,
    popupTitle: function (p) { return "Kerentanan " + p.KELAS; },
    popup: [["Skor weighted overlay", "SKOR"], ["P1 Jarak ke pemukiman (skor, 35%)", "P1_JRKPMK"],
            ["P2 Kepadatan pemukiman (skor, 25%)", "P2_KPDTN"], ["P3 Jarak ke konversi baru (skor, 25%)", "P3_JRKKNV"],
            ["P4 Luas petak sawah (skor, 15%)", "P4_LSPTK"], ["Sudah sawah sejak 2019", "SWH19_HA", "ha"],
            ["Kecamatan", "WADMKC"], ["Luas", "LUASHA", "ha"]],
    note: "Analisis raster 20 m dari klasifikasi sawah/pemukiman 2019 dan 2025. Empat parameter " +
          "direklasifikasi ke skor 1–5 (5 = paling rentan), lalu dihitung dengan weighted overlay " +
          "0,35·P1 + 0,25·P2 + 0,25·P3 + 0,15·P4 dan dipoligonkan per kelas. Hanya mencakup sawah 2025 di Kecamatan Labuapi."
  }
};

var THEME_ORDER = ["administrasi", "pt_lama", "pt_baru", "perubahan", "penguasaan", "rtrw",
                   "kesesuaian", "ketersediaan", "pangan", "sektor_lain", "karbon", "kerentanan"];
var THEME_GROUPS = [
  ["Data dasar", ["administrasi", "pt_lama", "pt_baru", "penguasaan", "rtrw"]],
  ["Peta hasil analisis", ["perubahan", "kesesuaian", "ketersediaan", "pangan", "sektor_lain", "karbon"]],
  ["Analisis raster", ["kerentanan"]]
];

var DESC = {
  administrasi: "Batas dan luas 10 kecamatan di Kabupaten Lombok Barat.",
  pt_lama: "Penggunaan tanah periode sebelumnya, dasar pembanding perubahan.",
  pt_baru: "Penggunaan tanah terkini tahun 2026 hasil pemutakhiran NPGT.",
  perubahan: "Tumpang susun penggunaan tanah lama dan baru: bagian mana yang berubah.",
  penguasaan: "Gambaran status hak dan penguasaan atas tanah.",
  rtrw: "Pola ruang menurut Rencana Tata Ruang Wilayah kabupaten.",
  kesesuaian: "Kecocokan penggunaan tanah baru dengan pola ruang RTRW.",
  ketersediaan: "Tanah yang masih tersedia untuk pemanfaatan dan pengembangan.",
  pangan: "Tanah tersedia yang diarahkan untuk kawasan pertanian pangan.",
  sektor_lain: "Tanah tersedia sesuai tata ruang untuk sektor non-pertanian.",
  karbon: "Kerapatan dan total cadangan karbon menurut tutupan lahan.",
  kerentanan: "Weighted overlay 4 parameter: seberapa rentan sawah 2025 di Labuapi berubah menjadi pemukiman."
};

// Bobot parameter weighted overlay kerentanan konversi sawah
var KR_PARAMS = [
  ["P1_JRKPMK", "P1 Jarak ke pemukiman", 0.35, "#6a51a3"],
  ["P2_KPDTN", "P2 Kepadatan pemukiman", 0.25, "#d6604d"],
  ["P3_JRKKNV", "P3 Jarak ke konversi baru", 0.25, "#f4a582"],
  ["P4_LSPTK", "P4 Luas petak sawah", 0.15, "#4393c3"]
];
