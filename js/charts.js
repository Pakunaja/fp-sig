// Grafik Plotly. Semua angka dihitung di browser dari atribut LUASHA fitur yang dimuat,
// sehingga ikut berubah saat filter kecamatan dipilih.
var PLOT_CFG = { displaylogo: false, responsive: true,
                 modeBarButtonsToRemove: ["lasso2d", "select2d", "autoScale2d", "zoom2d", "pan2d"] };
var FONT = { family: "Inter, Segoe UI, Arial, sans-serif", size: 11.5, color: "#1b2733" };

function nf(v, d) {
  d = d === undefined ? 2 : d;
  return Number(v).toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });
}
function shortLbl(s, n) {
  n = n || 36;
  s = String(s).replace("Tersedia untuk Kawasan ", "").replace("dalam rangka optimalisasi pengunaan tanah", "(optimalisasi)")
       .replace("sesuai tata ruang", "(sesuai TR)");
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}
// Jumlahkan nilai per kunci → [{k, v}] urut menurun
function agg(features, keyFn, valFn, filterFn) {
  var m = {};
  features.forEach(function (f) {
    var p = f.properties;
    if (filterFn && !filterFn(p)) return;
    var k = keyFn(p); m[k] = (m[k] || 0) + (valFn ? valFn(p) : p.LUASHA);
  });
  return Object.keys(m).map(function (k) { return { k: k, v: m[k] }; })
    .sort(function (a, b) { return b.v - a.v; });
}
function layout(xTitle, extra) {
  return Object.assign({
    font: FONT, margin: { l: 8, r: 16, t: 8, b: 42 }, paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
    xaxis: { title: { text: xTitle, font: { size: 11 } }, gridcolor: "#e9eef2", zeroline: false, tickformat: ",.0f", fixedrange: true },
    yaxis: { automargin: true, autorange: "reversed", tickfont: { size: 11 }, fixedrange: true },
    bargap: 0.28, hoverlabel: { bgcolor: "#fff", bordercolor: "#ccc", font: FONT }, separators: ",.",
    showlegend: false
  }, extra || {});
}
function onClick(div, cb) {
  var el = document.getElementById(div);
  el._cb = cb;
  if (!el._bound) { el.on("plotly_click", function (e) { if (el._cb && e.points.length) el._cb(e.points[0]); }); el._bound = true; }
}
function clearChart(div) { Plotly.purge(div); }

// Batang horizontal, satu batang per kategori; warna mengikuti warna peta
function hbar(div, items, colorFn, unit, o) {
  o = o || {};
  items = items.filter(function (d) { return d.v > 0; });
  if (o.top) items = items.slice(0, o.top);
  var refArea = o.refArea || 1, maxv = Math.max.apply(null, items.map(function (d) { return d.v; }).concat([1]));
  Plotly.react(div, [{
    type: "bar", orientation: "h",
    y: items.map(function (d) { return shortLbl(d.k); }), x: items.map(function (d) { return d.v; }),
    marker: { color: items.map(function (d) { return colorFn(d.k); }),
              opacity: items.map(function (d) { return o.hl && o.hl !== d.k ? 0.3 : 1; }),
              line: { color: "rgba(0,0,0,.35)", width: 0.6 } },
    customdata: items.map(function (d) { return [d.k, d.v / refArea * 100]; }),
    hovertemplate: "<b>%{customdata[0]}</b><br>%{x:,.2f} " + unit +
                   (unit === "ha" ? "<br>%{customdata[1]:.2f}% dari luas wilayah terpilih" : "") + "<extra></extra>",
    text: items.map(function (d) { return nf(d.v, unit === "ha" ? 1 : 0); }), textposition: "outside", cliponaxis: false,
    textfont: { size: 10.5, color: "#44515e" }
  }], layout(unit, { xaxis: Object.assign(layout(unit).xaxis, { range: [0, maxv * 1.22] }) }), PLOT_CFG);
  onClick(div, o.onClick ? function (pt) { o.onClick(pt.customdata[0]); } : null);
}

// Batang bertumpuk: baris = rowField, warna = colField
function stacked(div, features, rowField, colField, colors, o) {
  o = o || {};
  var rows = agg(features, function (p) { return p[rowField]; }, null, o.filter).map(function (d) { return d.k; });
  var cats = agg(features, function (p) { return p[colField]; }, null, o.filter).map(function (d) { return d.k; });
  if (o.catOrder) cats = o.catOrder.filter(function (c) { return cats.indexOf(c) >= 0; });
  var cell = {};
  features.forEach(function (f) {
    var p = f.properties; if (o.filter && !o.filter(p)) return;
    var k = p[rowField] + "|" + p[colField]; cell[k] = (cell[k] || 0) + p.LUASHA;
  });
  var traces = cats.map(function (c) {
    return { type: "bar", orientation: "h", name: shortLbl(c, 44), y: rows.map(function (r) { return shortLbl(r, 28); }),
             x: rows.map(function (r) { return cell[r + "|" + c] || 0; }),
             customdata: rows.map(function (r) { return [r, c]; }),
             marker: { color: colors[c] || "#999", line: { color: "#fff", width: 1 },
                       opacity: rows.map(function (r) {
                         return (o.dimRow && o.dimRow !== r) || (o.hl && o.hl !== c) ? 0.3 : 1; }) },
             hovertemplate: "<b>%{customdata[0]}</b><br>%{customdata[1]}<br>%{x:,.2f} ha<extra></extra>" };
  });
  Plotly.react(div, traces, layout("ha", {
    barmode: "stack", showlegend: true, legend: { orientation: "h", y: -0.16, x: 0, font: { size: 10.5 } },
    margin: { l: 8, r: 16, t: 8, b: 20 }
  }), PLOT_CFG);
  onClick(div, o.onClick ? function (pt) { o.onClick(pt.customdata[0], pt.customdata[1]); } : null);
}

// Perbandingan kelompok penggunaan tanah lama vs baru
function compareReklas(div, fcL, fcB, filt) {
  var a = agg(fcL.features, function (p) { return p.GREKLAS; }, null, filt);
  var b = agg(fcB.features, function (p) { return p.QREKLAS; }, null, filt);
  var cats = a.map(function (d) { return d.k; });
  b.forEach(function (d) { if (cats.indexOf(d.k) < 0) cats.push(d.k); });
  var val = function (s, c) { for (var i = 0; i < s.length; i++) if (s[i].k === c) return s[i].v; return 0; };
  Plotly.react(div, [
    { type: "bar", orientation: "h", name: "Lama", y: cats, x: cats.map(function (c) { return val(a, c); }),
      marker: { color: "#9aa5b1" }, hovertemplate: "<b>%{y}</b><br>Lama: %{x:,.2f} ha<extra></extra>" },
    { type: "bar", orientation: "h", name: "Baru (2026)", y: cats, x: cats.map(function (c) { return val(b, c); }),
      marker: { color: "#2a6fdb" }, hovertemplate: "<b>%{y}</b><br>Baru: %{x:,.2f} ha<extra></extra>" }
  ], layout("ha", { barmode: "group", showlegend: true, legend: { orientation: "h", y: -0.14, x: 0 }, bargap: 0.2,
                    margin: { l: 8, r: 16, t: 8, b: 20 } }), PLOT_CFG);
  onClick(div, null);
}

// Kontribusi tiap parameter weighted overlay (skor rata-rata × bobot) per kelas kerentanan
function paramContrib(div, features, classes, params, filt) {
  var sum = {}, area = {};
  features.forEach(function (f) {
    var p = f.properties; if (filt && !filt(p)) return;
    area[p.KELAS] = (area[p.KELAS] || 0) + p.LUASHA;
    params.forEach(function (q) { var k = p.KELAS + "|" + q[0]; sum[k] = (sum[k] || 0) + p[q[0]] * p.LUASHA; });
  });
  classes = classes.filter(function (c) { return area[c] > 0; });
  Plotly.react(div, params.map(function (q) {
    return { type: "bar", orientation: "h", name: q[1] + " (" + Math.round(q[2] * 100) + "%)", y: classes,
             x: classes.map(function (c) { return sum[c + "|" + q[0]] / area[c] * q[2]; }),
             customdata: classes.map(function (c) { return sum[c + "|" + q[0]] / area[c]; }),
             marker: { color: q[3], line: { color: "#fff", width: 1 } },
             hovertemplate: "<b>%{y}</b><br>" + q[1] + "<br>Skor rata-rata %{customdata:.2f} × " + q[2] +
                            " = %{x:.2f}<extra></extra>" };
  }), layout("Skor tertimbang (total = skor weighted overlay)", {
    barmode: "stack", showlegend: true, legend: { orientation: "h", y: -0.2, x: 0, font: { size: 10.5 } },
    margin: { l: 8, r: 16, t: 8, b: 20 }, xaxis: Object.assign(layout("").xaxis, { tickformat: ".1f", range: [0, 5],
    title: { text: "Skor tertimbang (total = skor overlay)", font: { size: 11 } } })
  }), PLOT_CFG);
  onClick(div, null);
}
