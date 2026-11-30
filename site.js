// Публичная страница цен рынка: data/prices.json (только цены товаров по нейтральным рынкам A, B… и время замера).
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const money = (v) => (v == null ? "—" : v < 1 ? v.toFixed(3) : v < 100 ? v.toFixed(2) : v.toFixed(0));
const COLORS = ["#f59e0b", "#60a5fa", "#34d399", "#f472b6", "#a78bfa", "#facc15", "#fb7185", "#22d3ee"];
function delta(v, cur) {
  if (v == null) return "—";
  const base = cur - v, pct = base ? (v / base) * 100 : 0;
  return `<span class="${v > 0 ? "up" : v < 0 ? "down" : ""}">${v > 0 ? "+" : ""}${money(v)} (${pct > 0 ? "+" : ""}${pct.toFixed(1)}%)</span>`;
}
let D = null, I = null, sortKey = "name", sortDir = 1;
function icon(g, size = 24) {
  if (!I) return "";
  const src = I.codes[g.type] || (g.cats || []).map((c) => I.cats[c]).find(Boolean) || I.stub;
  const a = I.atlases[src[0]], i = a ? a.names.indexOf(src[1]) : -1;
  if (i < 0) return "";
  const f1 = `assets/${a.file.replace("{size}", 32)}?v=${I.version}`, f2 = `assets/${a.file2x.replace("{size}", 32)}?v=${I.version}`;
  return `<span class="ic" style="width:${size}px;height:${size}px;background-image:image-set(url('${f1}') 1x, url('${f2}') 2x);` +
    `background-size:${size * a.names.length}px ${size}px;background-position:${-i * size}px 0"></span>`;
}
// показатели по выбранному рынку (или по среднему по рынкам)
function view(g) {
  const m = $("mkt").value, ms = Object.keys(g.markets);
  const one = m ? g.markets[m] : null;
  if (m && !one) return null;
  const pick = (k) => (one ? one[k] : avg(ms.map((x) => g.markets[x][k]).filter((v) => v != null)));
  const prices = ms.map((x) => g.markets[x].price);
  return { price: pick("price"), d1: pick("d1"), d7: pick("d7"), min7: pick("min7"), max7: pick("max7"),
    spread: prices.length > 1 ? Math.max(...prices) - Math.min(...prices) : null };
}
const avg = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : null);
function chart(g) {
  const W = 900, H = 240, P = 40, ms = Object.keys(g.markets).sort();
  const all = ms.flatMap((m) => g.markets[m].points);
  if (all.length < 2) return `<p class="sub">Пока один замер — график появится после следующих.</p>`;
  const ts = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const t0 = Math.min(...ts), t1 = Math.max(...ts), y0 = Math.min(...ys) * 0.97, y1 = Math.max(...ys) * 1.03;
  const X = (t) => P + (t - t0) / ((t1 - t0) || 1) * (W - 2 * P), Y = (v) => H - P + 10 - (v - y0) / ((y1 - y0) || 1) * (H - 2 * P);
  let grid = "";
  for (let d = new Date(t0 * 1000).setHours(0, 0, 0, 0) / 1000 + 86400; d < t1; d += 86400)
    grid += `<line x1="${X(d)}" x2="${X(d)}" y1="${P - 10}" y2="${H - P + 10}" stroke="currentColor" opacity=".15"/>` +
      `<text x="${X(d) + 2}" y="${H - 6}">${new Date(d * 1000).toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit" })}</text>`;
  const yl = [y0, (y0 + y1) / 2, y1].map((v) => `<text x="2" y="${Y(v) + 3}">${money(v)}</text>`).join("");
  const lines = ms.map((m, i) => { const pts = g.markets[m].points, c = COLORS[i % COLORS.length];
    return `<polyline fill="none" stroke="${c}" stroke-width="2" points="${pts.map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(" ")}"/>` +
      pts.map((p) => `<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="2.5" fill="${c}"><title>${esc(m)} ${new Date(p[0] * 1000).toLocaleString("ru-RU")}: ${money(p[1])}</title></circle>`).join(""); }).join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">${grid}${yl}${lines}</svg>`;
}
function show(type) {
  const g = D.goods.find((x) => x.type === type), el = $("detail");
  if (!g) { el.hidden = true; return; }
  const ms = Object.keys(g.markets).sort((a, b) => g.markets[a].price - g.markets[b].price);
  el.hidden = false;
  el.innerHTML = `<h2>${icon(g, 32)} ${esc(g.name)}</h2>
    <div class="sub">категории: ${esc((g.cats || []).map((c) => I.catNames[c] || c).join(", "))}</div>
    <div>${ms.map((m) => `<span class="mk" style="color:${COLORS[Object.keys(g.markets).sort().indexOf(m) % COLORS.length]}">●</span><span class="mk">${esc(m)}: <b>${money(g.markets[m].price)}</b>
      (сутки ${delta(g.markets[m].d1, g.markets[m].price)})</span>`).join("")}</div>
    ${ms.length > 1 ? `<div class="sub">дешевле всего — ${esc(ms[0])}, дороже всего — ${esc(ms[ms.length - 1])}</div>` : ""}${chart(g)}`;
  location.hash = type;
  el.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
function render() {
  const q = $("q").value.toLowerCase(), cat = $("cat").value;
  const rows = D.goods.filter((g) => (!q || g.name.toLowerCase().includes(q)) && (!cat || (g.cats || []).includes(cat)))
    .map((g) => ({ g, v: view(g) })).filter((r) => r.v)
    .sort((a, b) => { const x = sortKey === "name" ? a.g.name : a.v[sortKey], y = sortKey === "name" ? b.g.name : b.v[sortKey];
      return (typeof x === "number" && typeof y === "number" ? x - y : String(x ?? "").localeCompare(String(y ?? ""), "ru")) * sortDir; });
  document.querySelector("#list tbody").innerHTML = rows.map(({ g, v }) => `<tr data-t="${esc(g.type)}"><td>${icon(g)}${esc(g.name)}</td><td>${money(v.price)}</td>
    <td>${delta(v.d1, v.price)}</td><td>${delta(v.d7, v.price)}</td><td>${money(v.min7)}</td><td>${money(v.max7)}</td><td>${money(v.spread)}</td></tr>`).join("");
  document.querySelectorAll("#list tbody tr").forEach((tr) => { tr.onclick = () => show(tr.dataset.t); });
}
async function main() {
  const theme = localStorage.getItem("theme") || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
  document.documentElement.classList.toggle("light", theme === "light");
  $("theme").onclick = () => { const l = !document.documentElement.classList.contains("light");
    document.documentElement.classList.toggle("light", l); localStorage.setItem("theme", l ? "light" : "dark"); };
  [D, I] = await Promise.all([fetch("data/prices.json", { cache: "no-cache" }).then((r) => r.json()),
    fetch("assets/icons.json", { cache: "no-cache" }).then((r) => r.json()).catch(() => null)]);
  $("meta").textContent = `товаров: ${D.count} · рынков: ${D.markets.length} · обновлено ${new Date(D.generated * 1000).toLocaleString("ru-RU")}`;
  const cats = [...new Set(D.goods.flatMap((g) => g.cats || []))].sort((a, b) => (I.catNames[a] || a).localeCompare(I.catNames[b] || b, "ru"));
  $("cat").innerHTML += cats.map((c) => `<option value="${c}">${esc(I.catNames[c] || c)}</option>`).join("");
  $("mkt").innerHTML = `<option value="">среднее по рынкам</option>` + D.markets.map((m) => `<option>${esc(m)}</option>`).join("");
  $("q").oninput = render; $("cat").onchange = render; $("mkt").onchange = render;
  document.querySelectorAll("th[data-s]").forEach((th) => { th.onclick = () => { const k = th.dataset.s; sortDir = sortKey === k ? -sortDir : 1; sortKey = k; render(); }; });
  render();
  if (location.hash) show(decodeURIComponent(location.hash.slice(1)));
}
main();
