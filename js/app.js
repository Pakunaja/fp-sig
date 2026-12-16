var LAYERDATA = {};
var S = { theme: null, hl: null, kec: "", swipe: false, opacity: 0.8, divX: null };
var KEC_AREA = {}, ADMIN = null;
var $ = function (id) { return document.getElementById(id); };

// ---------- Peta & peta dasar ----------
var map = L.map("map", { preferCanvas: true, zoomSnap: 0.25 }).setView([-8.72, 116.08], 11);
var gsat = { maxZoom: 20, subdomains: ["0", "1", "2", "3"], attribution: "Imagery &copy; Google" };
var basemaps = {
  "Carto Positron (terang)": L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
    { maxZoom: 20, attribution: "&copy; OpenStreetMap &copy; CARTO" }),
  "OpenStreetMap": L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    { maxZoom: 19, attribution: "&copy; OpenStreetMap contributors" }),
  "Google Satellite": L.tileLayer("https://mt{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}", gsat),
  "Google Satellite + label (Hybrid)": L.tileLayer("https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}", gsat),
  "Citra Esri World Imagery": L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    { maxZoom: 19, attribution: "Tiles &copy; Esri" })
};
basemaps["Carto Positron (terang)"].addTo(map);
L.control.scale({ imperial: false, position: "bottomleft" }).addTo(map);

["kiri", "tema"].forEach(function (n, i) { map.createPane(n).style.zIndex = 400 + i; });
map.createPane("batas").style.zIndex = 450;
map.getPane("batas").style.pointerEvents = "none";

var batas = L.layerGroup().addTo(map);
var kecHi = L.layerGroup().addTo(map);
var layerCtl = L.control.layers(basemaps, { "Batas & label kecamatan": batas }, { position: "topright" }).addTo(map);

// Tombol kembali ke tampilan awal
var Home = L.Control.extend({ options: { position: "topleft" }, onAdd: function () {
  var d = L.DomUtil.create("div", "leaflet-bar leaflet-control leaflet-control-home");
  d.innerHTML = '<a href="#" title="Tampilan awal" role="button" aria-label="Tampilan awal">⌂</a>';
  L.DomEvent.on(d, "click", function (e) { L.DomEvent.stop(e); zoomToSelection(); });
  return d;
} });
new Home().addTo(map);

map.on("mousemove", function (e) {
  $("coords").textContent = "Lat " + nf(e.latlng.lat, 5) + "°  ·  Lon " + nf(e.latlng.lng, 5) + "°";
});

// ---------- Data (script tag: berjalan juga saat dibuka dari file lokal) ----------
var pending = {};
function loadData(name) {
  if (LAYERDATA[name] && LAYERDATA[name].type === "FeatureCollection") return Promise.resolve(LAYERDATA[name]);
  if (pending[name]) return pending[name];
  pending[name] = new Promise(function (res, rej) {
    var s = document.createElement("script");
    s.src = "data/" + name + ".js?v=20261216b";
    s.onload = function () { var t = LAYERDATA[name]; LAYERDATA[name] = topojson.feature(t, t.objects[name]); res(LAYERDATA[name]); };
    s.onerror = function () { rej(new Error("Gagal memuat data/" + name + ".js")); };
    document.body.appendChild(s);
  });
  return pending[name];
}
function busy(t) { $("loading").hidden = !t; if (t) $("loading-text").textContent = t; }

// ---------- Simbologi ----------
function catOf(cfg, p) {
  if (!cfg.graduated) return p[cfg.field];
  var v = Number(p[cfg.field]), g = cfg.graduated;
  for (var i = 0; i < g.length; i++) if (v <= g[i][0]) return g[i][2];
  return g[g.length - 1][2];
}
function colorOfCat(cfg, c) {
  if (cfg.graduated) { for (var i = 0; i < cfg.graduated.length; i++) if (cfg.graduated[i][2] === c) return cfg.graduated[i][1]; }
  return (cfg.colors && cfg.colors[c]) || "#999";
}
function inKec(p) { return !S.kec || p.WADMKC === S.kec; }
function styleFn(cfg) {
  return function (f) {
    var p = f.properties, on = inKec(p) && (!S.hl || catOf(cfg, p) === S.hl);
    return { fillColor: colorOfCat(cfg, catOf(cfg, p)), fillOpacity: on ? S.opacity : 0.07,
             color: on ? "#4a4a4a" : "#9aa", weight: on ? 0.3 : 0.15, opacity: on ? 0.7 : 0.3 };
  };
}

// ---------- Popup & tooltip ----------
function popupHtml(cfg, p) {
  var title = cfg.popupTitle ? cfg.popupTitle(p) : p[cfg.field];
  var rows = cfg.popup.map(function (r) {
    var v = p[r[1]];
    if (r[2]) v = nf(v) + " " + r[2];
    else if (typeof v === "number") v = nf(v);
    return "<tr><th>" + r[0] + "</th><td>" + (v === null || v === undefined ? "–" : v) + "</td></tr>";
  });
  var ref = KEC_AREA[p.WADMKC];
  if (ref && cfg !== THEMES.administrasi)
    rows.push("<tr><th>Porsi dari luas kecamatan</th><td>" + nf(p.LUASHA / ref * 100) + " %</td></tr>");
  rows.push("<tr><th>Porsi dari luas kabupaten</th><td>" + nf(p.LUASHA / LUAS_KAB * 100, 3) + " %</td></tr>");
  return "<div class='pp'><div class='pp-h'><span class='sw' style='background:" + colorOfCat(cfg, catOf(cfg, p)) +
         "'></span>" + title + "</div><table>" + rows.join("") + "</table></div>";
}
function makeLayer(cfg, fc, pane, sideLabel) {
  var g = L.geoJSON(fc, {
    pane: pane, style: styleFn(cfg),
    onEachFeature: function (f, l) {
      var p = f.properties;
      l.bindPopup(function () { return (sideLabel ? "<div class='side-tag'>" + sideLabel + "</div>" : "") + popupHtml(cfg, p); }, { maxWidth: 360 });
      l.bindTooltip(function () { return "<b>" + shortLbl(catOf(cfg, p), 60) + "</b><br>" + p.WADMKC; }, { sticky: true, className: "hov", direction: "top", offset: [0, -6] });
      l.on("mouseover", function () { l.setStyle({ weight: 2.2, color: "#111", opacity: 1 }); });
      l.on("mouseout", function () { g.resetStyle(l); });
    }
  });
  return g;
}

// ---------- Tampilkan tema ----------
var layers = { main: null, left: null };
function clearLayers() {
  ["main", "left"].forEach(function (k) { if (layers[k]) { map.removeLayer(layers[k]); layers[k] = null; } });
}
function setActiveCard() {
  document.querySelectorAll(".theme").forEach(function (el) {
    el.classList.toggle("active", !S.swipe && el.dataset.key === S.theme);
  });
}
function showTheme(key) {
  S.theme = key; S.hl = null; S.swipe = false; $("swipe").checked = false;
  setActiveCard(); setSwipeUi(false);
  var cfg = THEMES[key];
  busy("Memuat " + cfg.title + " …");
  loadData(key).then(function (fc) {
    if (S.theme !== key || S.swipe) return;
    clearLayers();
    layers.main = makeLayer(cfg, fc, "tema").addTo(map);
    if (cfg.focus && !S.kec) map.flyToBounds(layers.main.getBounds(), { padding: [30, 30], duration: 0.8 });
    $("map-title").textContent = cfg.title; $("map-desc").textContent = DESC[key];
    refreshAll(); busy(false);
  }).catch(function (e) { busy(e.message); });
}

// ---------- Mode geser (swipe) lama vs baru ----------
function startSwipe() {
  S.swipe = true; S.hl = null; S.theme = "pt_baru"; setActiveCard();
  busy("Memuat penggunaan tanah lama & baru …");
  Promise.all([loadData("pt_lama"), loadData("pt_baru")]).then(function (d) {
    if (!S.swipe) return;
    clearLayers();
    layers.left = makeLayer(THEMES.pt_lama, d[0], "kiri", "Penggunaan tanah LAMA").addTo(map);
    layers.main = makeLayer(THEMES.pt_baru, d[1], "tema", "Penggunaan tanah BARU 2026").addTo(map);
    $("map-title").textContent = "Penggunaan Tanah: Lama vs Baru";
    $("map-desc").textContent = "Geser garis oranye untuk membandingkan. Kiri: lama, kanan: baru 2026.";
    setSwipeUi(true); refreshAll(); busy(false);
  });
}
function setSwipeUi(on) {
  $("divider").hidden = !on;
  if (!on) { map.getPane("kiri").style.clip = ""; map.getPane("tema").style.clip = ""; return; }
  if (S.divX === null) S.divX = map.getSize().x / 2;
  updateClip();
}
function updateClip() {
  if (!S.swipe) return;
  var size = map.getSize();
  S.divX = Math.max(0, Math.min(size.x, S.divX));
  $("divider").style.left = S.divX + "px";
  var nw = map.containerPointToLayerPoint([0, 0]), se = map.containerPointToLayerPoint(size), cx = nw.x + S.divX;
  map.getPane("kiri").style.clip = "rect(" + nw.y + "px," + cx + "px," + se.y + "px," + nw.x + "px)";
  map.getPane("tema").style.clip = "rect(" + nw.y + "px," + se.x + "px," + se.y + "px," + cx + "px)";
}
map.on("move zoom resize", updateClip);
(function dragDivider() {
  var d = $("divider"), dragging = false;
  d.addEventListener("pointerdown", function (e) { dragging = true; d.setPointerCapture(e.pointerId); map.dragging.disable(); e.preventDefault(); });
  d.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    S.divX = e.clientX - $("map-wrap").getBoundingClientRect().left; updateClip();
  });
  ["pointerup", "pointercancel"].forEach(function (t) {
    d.addEventListener(t, function () { dragging = false; map.dragging.enable(); });
  });
})();

// ---------- Filter, sorotan, penyegaran ----------
function selArea() { return S.kec ? KEC_AREA[S.kec] : LUAS_KAB; }
function restyle() {
  if (layers.main) layers.main.setStyle(styleFn(S.swipe ? THEMES.pt_baru : THEMES[S.theme]));
  if (layers.left) layers.left.setStyle(styleFn(THEMES.pt_lama));
}
function setHl(c) { S.hl = S.hl === c ? null : c; restyle(); renderLegend(); renderPanel(); }
function setKec(k) {
  S.kec = k || ""; $("kec").value = S.kec;
  kecHi.clearLayers();
  if (S.kec && ADMIN) {
    ADMIN.features.forEach(function (f) {
      if (f.properties.WADMKC === S.kec)
        L.geoJSON(f, { pane: "batas", interactive: false, style: { fill: false, color: "#ff7a1a", weight: 3.5 } }).addTo(kecHi);
    });
  }
  zoomToSelection(); restyle(); refreshAll(true);
}
function zoomToSelection() {
  if (!ADMIN) return;
  var fs = ADMIN.features.filter(function (f) { return !S.kec || f.properties.WADMKC === S.kec; });
  map.flyToBounds(L.geoJSON({ type: "FeatureCollection", features: fs }).getBounds(), { padding: [30, 30], duration: 0.8 });
}
function refreshAll() { renderLegend(); renderPanel(); }

// ---------- Legenda interaktif ----------
function renderLegend() {
  var cfg = S.swipe ? THEMES.pt_baru : THEMES[S.theme];
  if (!cfg || !layers.main) return;
  var feats = layers.main.toGeoJSON().features;
  if (S.swipe) feats = feats.concat(LAYERDATA.pt_lama.features.map(function (f) {
    return { properties: { QNAME25: f.properties.GNAME25, WADMKC: f.properties.WADMKC, LUASHA: 0 } }; }));
  var area = {};
  feats.forEach(function (f) {
    var p = f.properties, c = catOf(cfg, p);
    if (!(c in area)) area[c] = 0;
    if (inKec(p)) area[c] += p.LUASHA;
  });
  var keys = cfg.graduated ? cfg.graduated.map(function (g) { return g[2]; }) : Object.keys(cfg.colors);
  keys = keys.filter(function (k) { return k in area && (!S.kec || S.swipe || area[k] > 0); });
  $("legend-title").textContent = S.swipe ? "Penggunaan tanah (lama & baru)" : cfg.legendTitle;
  $("legend-reset").hidden = !S.hl;
  $("legend-items").innerHTML = keys.map(function (k) {
    var cls = S.hl ? (S.hl === k ? " on" : " dim") : "";
    return "<button class='li" + cls + "' data-k='" + k.replace(/'/g, "&#39;") + "'><span class='sw' style='background:" +
           colorOfCat(cfg, k) + "'></span><span>" + k + "</span>" +
           (S.swipe ? "" : "<em>" + nf(area[k], 1) + " ha</em>") + "</button>";
  }).join("") + "<div class='li static'><span class='ln'></span><span>Batas kecamatan</span></div>";
  document.querySelectorAll("#legend-items .li[data-k]").forEach(function (b) {
    b.addEventListener("click", function () { setHl(b.dataset.k); });
  });
}
$("legend-reset").addEventListener("click", function () { setHl(S.hl); });

// ---------- KPI & grafik ----------
function kpis(list) {
  $("kpis").innerHTML = list.map(function (k) {
    return "<div class='kpi'><span>" + k[0] + "</span><b>" + k[1] + "</b><small>" + (k[2] || "") + "</small></div>";
  }).join("");
}
function pct(v) { return nf(v / selArea() * 100, 1) + "%"; }
function titles(a, b, single) {
  var where = S.kec ? "Kecamatan " + S.kec : "Kabupaten Lombok Barat";
  $("c1-title").innerHTML = a + "<small>" + where + "</small>";
  $("c2-title").innerHTML = b ? b : "";
  $("card2").hidden = !!single; $("charts").classList.toggle("single", !!single);
  if (single) clearChart("chart2");
}
var KEC_ORDER = null;
function renderPanel() {
  var key = S.swipe ? "pt_baru" : S.theme, cfg = THEMES[key];
  if (!layers.main) return;
  var fs = LAYERDATA[key].features, area = selArea(), where = S.kec ? "Kec. " + S.kec : "kabupaten";
  var byCat = agg(fs, function (p) { return catOf(cfg, p); }, null, inKec);
  var colorFn = function (c) { return colorOfCat(cfg, c); };
  var hbarCat = function (top) { hbar("chart1", byCat, colorFn, "ha", { top: top, hl: S.hl, refArea: area, onClick: setHl }); };
  var kecClick = function (row) { setKec(S.kec === row ? "" : row); };
  var stackKec = function (title) {
    $("c2-title").innerHTML = title + "<small>Klik batang untuk memilih kecamatan</small>";
    stacked("chart2", fs, "WADMKC", cfg.field, cfg.colors, { dimRow: S.kec, hl: S.hl, catOrder: Object.keys(cfg.colors), onClick: kecClick });
  };
  $("chart-note").textContent = cfg.note || "";
  var top = byCat[0] || { k: "–", v: 0 };

  switch (key) {
    case "administrasi":
      var kecs = agg(fs, function (p) { return p.WADMKC; });
      kpis([["Luas " + where, nf(area, 1) + " ha", S.kec ? pct(area).replace("%", "") + "% dari luas kabupaten" : "10 kecamatan"],
            ["Kecamatan terluas", kecs[0].k, nf(kecs[0].v, 1) + " ha (" + nf(kecs[0].v / LUAS_KAB * 100, 1) + "%)"],
            ["Kecamatan terkecil", kecs[kecs.length - 1].k, nf(kecs[kecs.length - 1].v, 1) + " ha"]]);
      titles("Luas wilayah per kecamatan", null, true);
      $("c1-title").innerHTML = "Luas wilayah per kecamatan<small>Klik batang untuk memilih kecamatan</small>";
      hbar("chart1", kecs, colorFn, "ha", { hl: S.kec || null, refArea: LUAS_KAB, onClick: kecClick });
      break;

    case "pt_lama": case "pt_baru":
      kpis([["Luas " + where, nf(area, 1) + " ha", (S.swipe ? "Mode geser lama vs baru" : byCat.length + " kelas penggunaan tanah")],
            ["Penggunaan terluas", shortLbl(top.k, 26), nf(top.v, 1) + " ha · " + pct(top.v)],
            ["Kelas kedua", shortLbl((byCat[1] || top).k, 26), nf((byCat[1] || top).v, 1) + " ha · " + pct((byCat[1] || top).v)]]);
      titles("15 kelas penggunaan tanah terluas" + (S.swipe ? " (baru 2026)" : ""),
             "Kelompok penggunaan tanah: lama vs baru<small>Luas per kelompok (ha)</small>");
      hbarCat(15);
      Promise.all([loadData("pt_lama"), loadData("pt_baru")]).then(function (d) { compareReklas("chart2", d[0], d[1], inKec); });
      break;

    case "perubahan":
      var ch = function (p) { return inKec(p) && p.GQREKLAS === "Berubah"; };
      var ber = agg(fs, function () { return "x"; }, null, ch)[0] || { v: 0 };
      var pair = agg(fs, function (p) { return p.GNAME25 + " → " + p.QNAME25; }, null, ch)[0] || { k: "–", v: 0 };
      kpis([["Luas " + where, nf(area, 1) + " ha", ""],
            ["Luas berubah", nf(ber.v, 1) + " ha", pct(ber.v) + " dari luas " + where],
            ["Perubahan terbesar", nf(pair.v, 1) + " ha", pair.k]]);
      titles("Berubah MENJADI (10 terbesar)", "Berubah DARI (10 terbesar)<small>Penggunaan tanah lama yang berubah</small>");
      hbar("chart1", agg(fs, function (p) { return p.QNAME25; }, null, ch), function (c) { return PT_COLORS[c] || "#999"; }, "ha", { top: 10, refArea: area });
      hbar("chart2", agg(fs, function (p) { return p.GNAME25; }, null, ch), function (c) { return PT_COLORS[c] || "#999"; }, "ha", { top: 10, refArea: area });
      break;

    case "penguasaan":
      var belum = byCat.filter(function (d) { return d.k.indexOf("belum terdaftar") >= 0; }).reduce(function (a, d) { return a + d.v; }, 0);
      kpis([["Luas " + where, nf(area, 1) + " ha", byCat.length + " jenis penguasaan"],
            ["Sudah terdaftar", pct(area - belum), nf(area - belum, 1) + " ha"],
            ["Belum terdaftar", pct(belum), nf(belum, 1) + " ha"]]);
      titles("Luas per jenis penguasaan tanah"); hbarCat(); stackKec("Penguasaan tanah per kecamatan");
      break;

    case "rtrw":
      kpis([["Luas " + where, nf(area, 1) + " ha", byCat.length + " kawasan pola ruang"],
            ["Kawasan terluas", shortLbl(top.k.replace("Kawasan ", ""), 26), nf(top.v, 1) + " ha · " + pct(top.v)],
            ["Kawasan kedua", shortLbl((byCat[1] || top).k.replace("Kawasan ", ""), 26), nf((byCat[1] || top).v, 1) + " ha"]]);
      titles("Luas per kawasan pola ruang"); hbarCat(); stackKec("Pola ruang per kecamatan");
      break;

    case "kesesuaian":
      var v = function (c) { var x = byCat.filter(function (d) { return d.k === c; })[0]; return x ? x.v : 0; };
      kpis([["Sesuai RTRW", pct(v("Sesuai")), nf(v("Sesuai"), 1) + " ha"],
            ["Mendukung", pct(v("Mendukung")), nf(v("Mendukung"), 1) + " ha"],
            ["Tidak sesuai RTRW", pct(v("Tidak Sesuai")), nf(v("Tidak Sesuai"), 1) + " ha"]]);
      titles("Luas per status kesesuaian", "Kesesuaian per kawasan RTRW<small>Klik segmen untuk menyorot status</small>");
      hbarCat();
      stacked("chart2", fs, "NAMOBJ", "KSPOLA", cfg.colors, { filter: inKec, hl: S.hl, catOrder: Object.keys(cfg.colors),
              onClick: function (r, c) { setHl(c); } });
      break;

    case "ketersediaan":
      var w = function (c) { var x = byCat.filter(function (d) { return d.k === c; })[0]; return x ? x.v : 0; };
      kpis([["Tanah tersedia", nf(w("Tersedia"), 1) + " ha", pct(w("Tersedia")) + " dari luas " + where],
            ["Tidak tersedia", nf(w("Tidak Tersedia"), 1) + " ha", pct(w("Tidak Tersedia"))],
            ["Belum terpetakan (No Data)", nf(w("No Data"), 1) + " ha", pct(w("No Data"))]]);
      titles("Luas per status ketersediaan"); hbarCat(); stackKec("Ketersediaan per kecamatan");
      break;

    case "pangan": case "sektor_lain":
      var tot = byCat.reduce(function (a, d) { return a + d.v; }, 0);
      kpis([["Luas berpotensi", nf(tot, 1) + " ha", pct(tot) + " dari luas " + where],
            ["Arahan terluas", shortLbl(top.k, 30), nf(top.v, 1) + " ha"],
            ["Jumlah arahan", String(byCat.length), key === "pangan" ? "kelas pertanian pangan" : "kelas sektor lain"]]);
      titles("Luas per arahan"); hbarCat(); stackKec("Luas potensi per kecamatan");
      break;

    case "karbon":
      var ton = agg(fs, function (p) { return p.Std_C_Q; }, function (p) { return p.Ton_C_Q; }, inKec);
      var tt = ton.reduce(function (a, d) { return a + d.v; }, 0);
      var kd = {}; fs.forEach(function (f) { kd[f.properties.Std_C_Q] = f.properties.Kdgn_C_Q; });
      var hut = ton.filter(function (d) { return d.k === "Hutan Lahan Kering Primer"; })[0] || { v: 0 };
      kpis([["Total cadangan karbon", nf(tt / 1e6, 2) + " juta ton C", where],
            ["Rata-rata kerapatan", nf(tt / area, 1) + " ton C/ha", "total ton C ÷ luas"],
            ["Dari hutan lahan kering primer", nf(tt ? hut.v / tt * 100 : 0, 1) + "%", nf(hut.v, 0) + " ton C"]]);
      titles("Cadangan karbon per tutupan lahan", "Cadangan karbon per kecamatan<small>Klik batang untuk memilih kecamatan</small>");
      hbar("chart1", ton, function (c) { return colorOfCat(cfg, catOf(cfg, { Kdgn_C_Q: kd[c] })); }, "ton C",
           { hl: null, onClick: function (c) { setHl(catOf(cfg, { Kdgn_C_Q: kd[c] })); } });
      hbar("chart2", agg(fs, function (p) { return p.WADMKC; }, function (p) { return p.Ton_C_Q; }),
           function (c) { return !S.kec || S.kec === c ? "#5b45e0" : "#cfc8f7"; }, "ton C", { onClick: kecClick });
      break;

    case "kerentanan":
      var swh = byCat.reduce(function (a, d) { return a + d.v; }, 0);
      var kv = function (c) { var x = byCat.filter(function (d) { return d.k === c; })[0]; return x ? x.v : 0; };
      var hi = kv("Tinggi") + kv("Sangat Tinggi");
      var sk = agg(fs, function () { return "x"; }, function (p) { return p.SKOR * p.LUASHA; }, inKec)[0] || { v: 0 };
      var ps = function (v) { return swh ? nf(v / swh * 100, 1) + "%" : "–"; };
      kpis([["Sawah 2025 dinilai", nf(swh, 1) + " ha", S.kec && S.kec !== "Labuapi" ? "Analisis hanya tersedia untuk Kec. Labuapi" : "Kec. Labuapi, raster 20 m"],
            ["Kerentanan tinggi + sangat tinggi", nf(hi, 1) + " ha", ps(hi) + " dari sawah yang dinilai"],
            ["Rata-rata skor (tertimbang luas)", swh ? nf(sk.v / swh, 2) : "–", "skala 1 (aman) – 5 (sangat rentan)"]]);
      titles("Luas sawah per kelas kerentanan",
             "Kontribusi parameter terhadap skor<small>Rata-rata skor × bobot, tertimbang luas</small>");
      $("c1-title").innerHTML = "Luas sawah per kelas kerentanan<small>Kecamatan Labuapi · klik batang untuk menyorot</small>";
      hbar("chart1", Object.keys(cfg.colors).map(function (c) { return { k: c, v: kv(c) }; }), colorFn, "ha",
           { hl: S.hl, refArea: swh || 1, onClick: setHl });
      paramContrib("chart2", fs, Object.keys(cfg.colors), KR_PARAMS, inKec);
      break;
  }
}

// ---------- Panel samping ----------
(function buildSidebar() {
  var html = "";
  THEME_GROUPS.forEach(function (g) {
    html += "<div class='grp'>" + g[0] + "</div>";
    g[1].forEach(function (k) {
      var c = THEMES[k], cols = c.graduated ? c.graduated.map(function (x) { return x[1]; }) : Object.values(c.colors);
      cols = cols.filter(function (x) { return x !== "#f3f3f3" && x !== "#fbf6e9"; }).slice(0, 8);
      html += "<button class='theme' data-key='" + k + "'><b>" + c.title + "</b><div class='strip'>" +
              cols.map(function (x) { return "<i style='background:" + x + "'></i>"; }).join("") + "</div></button>";
    });
  });
  $("themes").innerHTML = html;
  document.querySelectorAll(".theme").forEach(function (el) {
    el.addEventListener("click", function () { showTheme(el.dataset.key); });
  });
  $("opacity").addEventListener("input", function (e) {
    S.opacity = e.target.value / 100; $("opv").textContent = e.target.value + "%"; restyle();
  });
  $("swipe").addEventListener("change", function (e) { if (e.target.checked) startSwipe(); else showTheme("pt_baru"); });
  $("kec").addEventListener("change", function (e) { setKec(e.target.value); });
  $("btn-side").addEventListener("click", function () {
    document.body.classList.toggle("side-off"); setTimeout(function () { map.invalidateSize(); }, 300);
  });
})();

// ---------- Mulai: batas kecamatan, lalu tema awal ----------
loadData("administrasi").then(function (fc) {
  ADMIN = fc;
  L.geoJSON(fc, { pane: "batas", interactive: false, style: { fill: false, color: "#1d1d1d", weight: 1.6, dashArray: "6 3 1 3" } }).addTo(batas);
  fc.features.sort(function (a, b) { return a.properties.WADMKC < b.properties.WADMKC ? -1 : 1; }).forEach(function (f) {
    var p = f.properties; KEC_AREA[p.WADMKC] = p.LUASHA;
    var c = p.WADMKC === "Sekotong" ? L.latLng(-8.80, 115.95) : L.geoJSON(f).getBounds().getCenter();
    L.marker(c, { pane: "batas", interactive: false, icon: L.divIcon({ className: "kec-label", html: p.WADMKC, iconSize: null }) }).addTo(batas);
    var o = document.createElement("option"); o.value = o.textContent = p.WADMKC; $("kec").appendChild(o);
  });
  map.fitBounds(L.geoJSON(fc).getBounds(), { padding: [20, 20] });
  showTheme("pt_baru");
});
