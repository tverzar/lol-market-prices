// Публичная страница цен рынка Lands of Lords. Данные: data/prices.json (только цены по нейтральным рынкам A, B… и время),
// assets/icons.json (атласы значков), i18n.json (английские названия товаров из справки игры, категории RU/EN, группы).
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const store = { get(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const COLORS = ["#f2a93b", "#5aa9ff", "#3ccf8e", "#f472b6", "#a78bfa", "#facc15", "#fb7185", "#22d3ee"];
const T = {
  ru: { title: "Lands of Lords — цены рынка", desc: (c) => `Рынок континента ${c}: цены товаров на рынках игры Lands of Lords. Обновление раз в 12 часов; рынки обозначены буквами (A, B, …) — цены в разных местах континента различаются.`,
    meta: (n, m, d) => `товаров: ${n} · рынков: ${m} · обновлено ${d}`, all: "Все товары", search: "Поиск товара", mktAvg: "среднее по рынкам", compare: "сравнить рынки",
    sort: { name: "по названию", price: "по цене", d1: "по изменению за сутки", demand: "по спросу" }, cols: ["Товар", "Цена", "Сутки", "Неделя", "Мин 7 дн.", "Макс 7 дн.", "Спрос", "7 дней"],
    cmpCols: ["Товар", "Дешевле всего", "Дороже всего", "Разница"], price: "цена", min: "мин 7 дн.", max: "макс 7 дн.", avg: "среднее 7 дн.", demand: "спрос", supply: "предложение",
    quality: "качество", one: (d) => `1 замер (${d})`, linesLater: "Линии появятся после следующих сборов (раз в 12 ч). Наведите или нажмите на точку — рынок, время и цена.", oneSoFar: "пока 1 замер", samples: "замеров", cats: "категории", noTr: "нет английского названия",
    foot: "Неофициальная страница. Цена — рыночная цена за единицу из списка рынка игры. Сделок не совершается, личных данных нет." },
  en: { title: "Lands of Lords — Market Prices", desc: (c) => `${c} continent market: prices of goods on Lands of Lords markets. Updated every 12 hours; markets are labelled A, B, … — prices differ across the continent.`,
    meta: (n, m, d) => `goods: ${n} · markets: ${m} · updated ${d}`, all: "All goods", search: "Search goods", mktAvg: "average of markets", compare: "compare markets",
    sort: { name: "by name", price: "by price", d1: "by 24h change", demand: "by demand" }, cols: ["Goods", "Price", "24h", "Week", "Min 7d", "Max 7d", "Demand", "7 days"],
    cmpCols: ["Goods", "Cheapest", "Most expensive", "Spread"], price: "price", min: "min 7d", max: "max 7d", avg: "average 7d", demand: "demand", supply: "supply",
    quality: "quality", one: (d) => `1 sample (${d})`, linesLater: "Lines will appear after the next collections (every 12 h). Hover or tap a point for market, time and price.", oneSoFar: "1 sample so far", samples: "samples", cats: "categories", noTr: "no English name",
    foot: "Unofficial page. Price is the market price per unit from the game's market list. No trades are made, no personal data." },
};
let D, I, L, lang, S = { metric: store.get("metric", "price"), cat: "", view: store.get("view", "table"), sort: "name", detail: null, show: null };
const tr = () => T[lang];
const money = (v) => (v == null ? "—" : v < 1 ? v.toFixed(3) : v < 100 ? v.toFixed(2) : Math.round(v).toLocaleString(lang));
const dt = (t) => new Date(t * 1000).toLocaleString(lang, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const mlab = (m) => (lang === "en" ? "Market " : "Рынок ") + m;
const gname = (g) => (lang === "en" ? (L.goods_en[g.type] || `${g.name} *`) : g.name);
const cname = (c) => (L.cats[c] ? L.cats[c][lang] : c);
const contName = (c) => (D.continents[c] ? D.continents[c][lang] : c);
function delta(v, cur) {
  if (v == null) return "—";
  const base = cur - v, pct = base ? (v / base) * 100 : 0;
  return `<span class="${v > 0 ? "up" : v < 0 ? "down" : ""}">${v > 0 ? "▲" : v < 0 ? "▼" : ""} ${pct.toFixed(1)}%</span>`;
}
function iconRef(src, size, title = "") {
  const a = I.atlases[src[0]], i = a ? a.names.indexOf(src[1]) : -1;
  if (i < 0) return "";
  const at = size > 32 ? 64 : 32;
  const f1 = `assets/${a.file.replace("{size}", at)}?v=${I.version}`, f2 = `assets/${a.file2x.replace("{size}", at)}?v=${I.version}`;
  return `<span class="ic" title="${esc(title)}" style="width:${size}px;height:${size}px;background-image:image-set(url('${f1}') 1x, url('${f2}') 2x);` +
    `background-size:${size * a.names.length}px ${size}px;background-position:${-i * size}px 0"></span>`;
}
const goodIcon = (g, size) => iconRef(I.codes[g.type] || (g.cats || []).map((c) => I.cats[c]).find(Boolean) || I.stub, size, gname(g));
const catIcon = (c, size) => iconRef(I.cats[c] || I.stub, size, cname(c));
// рынки текущего континента
const contMarkets = () => D.markets.filter((m) => (D.market_continent[m] || "") === $("cont").value);
function mk(g) { const ms = contMarkets(); return Object.fromEntries(Object.entries(g.markets).filter(([m]) => ms.includes(m))); }
const avg = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : null);
function view(g) {
  const m = $("mkt").value, ms = mk(g), keys = Object.keys(ms);
  if (!keys.length || (m && !ms[m])) return null;
  const pick = (k) => (m ? ms[m][k] : avg(keys.map((x) => ms[x][k]).filter((v) => v != null)));
  const prices = keys.map((x) => [x, ms[x].price]).sort((a, b) => a[1] - b[1]);
  const pts = m ? ms[m].points : (ms[keys[0]] || {}).points || [];
  const dpts = pts.filter((p) => p[2] != null).map((p) => [p[0], p[2]]);
  return { price: pick("price"), d1: pick("d1"), d7: pick("d7"), min7: pick("min7"), max7: pick("max7"), demand: pick("demand"), supply: pick("supply"), quality: pick("quality"),
    dpts, cheap: prices[0], dear: prices[prices.length - 1], spread: prices.length > 1 ? prices[prices.length - 1][1] - prices[0][1] : null, pts };
}
// спрос за сутки: стрелка и мини-график (последний замер против замера сутки назад или самого раннего)
function dtrend(pts) {
  if (!pts || pts.length < 2) return "";
  const last = pts[pts.length - 1], base = [...pts].reverse().find((p) => p[0] <= last[0] - 86400) || pts[0];
  const d = base[1] ? (last[1] - base[1]) / base[1] * 100 : 0;
  return `<span class="${d > 0 ? "up" : d < 0 ? "down" : "muted"}" title="24h">${d > 0 ? "▲" : d < 0 ? "▼" : "•"}${Math.abs(d).toFixed(0)}%</span>${spark(pts.filter((p) => p[0] >= last[0] - 86400), 44, 16)}`;
}
function spark(pts, w = 90, h = 26) {
  if (!pts || !pts.length) return "";
  if (pts.length === 1) return `<svg class="spark" width="${w}" height="${h}"><line x1="${w / 2 - 8}" x2="${w / 2 + 8}" y1="${h / 2}" y2="${h / 2}" stroke="var(--mut)" stroke-width="2"/><circle cx="${w / 2}" cy="${h / 2}" r="3" fill="var(--acc)"/></svg>`;
  const ys = pts.map((p) => p[1]), lo = Math.min(...ys), hi = Math.max(...ys), t0 = pts[0][0], t1 = pts[pts.length - 1][0];
  const X = (t) => 2 + (t - t0) / ((t1 - t0) || 1) * (w - 4), Y = (v) => h - 3 - (v - lo) / ((hi - lo) || 1) * (h - 6);
  const c = ys[ys.length - 1] >= ys[0] ? "var(--up)" : "var(--down)";
  return `<svg class="spark" width="${w}" height="${h}"><polyline fill="none" stroke="${c}" stroke-width="2" points="${pts.map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(" ")}"/></svg>`;
}
const METRIC_IDX = { price: 1, demand: 2, supply: 3 };
function bigChart(g, chosen) {
  const K = METRIC_IDX[S.metric] || 1;   // график цены / спроса / предложения — те же оси, точки и подсказки
  g = { ...g, markets: Object.fromEntries(Object.entries(g.markets).map(([m, x]) =>
    [m, { ...x, points: x.points.map((p) => [p[0], p[K]]).filter((p) => p[1] != null) }])) };
  const W = 1000, H = 320, PL = 56, PR = 20, PT = 20, PB = 44, ms = Object.keys(mk(g)).sort().filter((m) => chosen.includes(m));
  const all = ms.flatMap((m) => g.markets[m].points);
  if (!all.length) return "";
  const ts = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  let t0 = Math.min(...ts), t1 = Math.max(...ts);
  if (t1 - t0 < 6 * 3600) { const mid = (t0 + t1) / 2; t0 = mid - 6 * 3600; t1 = mid + 6 * 3600; }
  const pad = (t1 - t0) * 0.04; t0 -= pad; t1 += pad;
  const lo = Math.min(...ys), hi = Math.max(...ys), yp = (hi - lo) * 0.15 || hi * 0.05 || 1, y0 = lo - yp, y1 = hi + yp;
  const X = (t) => PL + (t - t0) / (t1 - t0) * (W - PL - PR), Y = (v) => PT + (y1 - v) / (y1 - y0) * (H - PT - PB);
  // ось X: при коротком периоде — по часам, при длинном — по дням
  const span = t1 - t0, hourly = span <= 3 * 86400;
  const step = hourly ? [1, 2, 3, 6, 12].map((h) => h * 3600).find((s) => span / s <= 10) || 43200 : Math.max(1, Math.ceil(span / 86400 / 10)) * 86400;
  let axis = `<line x1="${PL}" x2="${W - PR}" y1="${H - PB}" y2="${H - PB}" stroke="currentColor" opacity=".35"/>`;
  const first = hourly ? Math.ceil(t0 / step) * step : new Date(t0 * 1000).setHours(0, 0, 0, 0) / 1000 + 86400;
  for (let t = first; t <= t1; t += step) {
    const d = new Date(t * 1000), lab = hourly ? (d.getHours() === 0 || t === first ? d.toLocaleDateString(lang, { day: "2-digit", month: "2-digit" }) + " " : "") +
      d.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString(lang, { day: "2-digit", month: "2-digit" });
    axis += `<line x1="${X(t)}" x2="${X(t)}" y1="${PT}" y2="${H - PB}" stroke="currentColor" opacity=".08"/>` +
      `<line x1="${X(t)}" x2="${X(t)}" y1="${H - PB}" y2="${H - PB + 5}" stroke="currentColor" opacity=".4"/><text x="${X(t)}" y="${H - PB + 20}" text-anchor="middle">${lab}</text>`;
  }
  const yl = [y0 + (y1 - y0) * 0.1, (y0 + y1) / 2, y1 - (y1 - y0) * 0.1].map((v) =>
    `<text x="${PL - 8}" y="${Y(v) + 4}" text-anchor="end">${money(v)}</text><line x1="${PL}" x2="${W - PR}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".08"/>`).join("");
  const dot = (m, c, p) => `<circle class="pt" cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="6" fill="${c}" stroke="var(--bg2)" stroke-width="2" ` +
    `data-tip="${esc(mlab(m))} · ${esc(dt(p[0]))} · ${money(p[1])}"/>`;
  const series = ms.map((m) => { const c = COLORS[D.markets.indexOf(m) % COLORS.length], pts = g.markets[m].points;
    if (pts.length === 1) { const p = pts[0];
      return `<line x1="${PL}" x2="${W - PR}" y1="${Y(p[1])}" y2="${Y(p[1])}" stroke="${c}" stroke-width="1.5" stroke-dasharray="6 6" opacity=".7"/>` +
        `<text x="${W - PR - 4}" y="${Y(p[1]) - 8}" text-anchor="end" style="fill:${c};font-size:13px">${esc(mlab(m))}: ${money(p[1])} — ${tr().oneSoFar}</text>` + dot(m, c, p); }
    return `<polyline fill="none" stroke="${c}" stroke-width="3" points="${pts.map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(" ")}"/>` + pts.map((p) => dot(m, c, p)).join(""); }).join("");
  const legend = ms.map((m) => { const c = COLORS[D.markets.indexOf(m) % COLORS.length], n = g.markets[m].points.length;
    return `<span class="lg"><svg width="26" height="12"><line x1="1" x2="25" y1="6" y2="6" stroke="${c}" stroke-width="3" ${n < 2 ? 'stroke-dasharray="5 4"' : ""}/><circle cx="13" cy="6" r="4" fill="${c}"/></svg>` +
      `${esc(mlab(m))} · ${tr().samples}: ${n}</span>`; }).join("");
  const anyOne = ms.some((m) => g.markets[m].points.length < 2);
  return `<div class="chartbox"><svg viewBox="0 0 ${W} ${H}" width="100%" class="chart">${axis}${yl}${series}</svg><div id="tip" class="tip" hidden></div></div>
    <div class="legend">${legend}</div>${anyOne ? `<div class="muted">${tr().linesLater}</div>` : ""}`;
}
function bindChartTips(root) {
  const box = root.querySelector(".chartbox"), tip = root.querySelector("#tip");
  if (!box) return;
  const show = (el) => { const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
    tip.textContent = el.dataset.tip; tip.hidden = false;
    tip.style.left = Math.min(b.width - 10, Math.max(10, r.left - b.left + r.width / 2)) + "px"; tip.style.top = (r.top - b.top - 8) + "px"; };
  box.querySelectorAll(".pt").forEach((el) => { el.onmouseenter = () => show(el); el.onclick = (e) => { e.stopPropagation(); show(el); }; el.onmouseleave = () => { tip.hidden = true; }; });
  box.onclick = () => { tip.hidden = true; };
}
function showDetail(type) {
  const g = D.goods.find((x) => x.type === type), el = $("detail");
  S.detail = g ? type : null;
  if (!g) { el.hidden = true; return; }
  const ms = Object.keys(mk(g)).sort();
  S.show = S.show && S.show.length ? S.show.filter((m) => ms.includes(m)) : ms;
  if (!S.show.length) S.show = ms;
  const v = view(g) || {}, all = ms.flatMap((m) => g.markets[m].points.map((p) => p[1]));
  el.hidden = false;
  el.innerHTML = `<button class="close" id="dclose">✕</button><h2>${goodIcon(g, 64)} ${esc(gname(g))}</h2>
    <div class="muted">${tr().cats}: ${(g.cats || []).map(cname).map(esc).join(", ")}${lang === "en" && !L.goods_en[g.type] ? ` · * ${tr().noTr}` : ""}</div>
    <div class="stats">${[[tr().price, money(v.price)], [tr().min, money(v.min7)], [tr().max, money(v.max7)], [tr().avg, money(avg(all))],
      [tr().demand, money(v.demand)], [tr().supply, money(v.supply)], [tr().quality, v.quality != null ? Math.round(v.quality * 50) + "%" : "—"]]
      .map(([k, x]) => `<div class="stat"><span class="muted">${k}</span><b>${x}</b></div>`).join("")}</div>
    <div class="mkts">${ms.map((m) => { const c = COLORS[D.markets.indexOf(m) % COLORS.length], x = g.markets[m];
      return `<label><input type="checkbox" data-m="${esc(m)}" ${S.show.includes(m) ? "checked" : ""}><span style="color:${c}">●</span> ${esc(mlab(m))}: <b>${money(x.price)}</b> ${delta(x.d1, x.price)} <span class="muted">· ${tr().samples}: ${x.points.length}</span></label>`; }).join("")}</div>
    <div class="seg" id="metric">${["price", "demand", "supply"].map((k) => `<button data-k="${k}" class="${S.metric === k ? "on" : ""}">${tr()[k]}</button>`).join("")}</div>
    ${bigChart(g, S.show)}`;
  el.querySelectorAll("#metric [data-k]").forEach((b) => { b.onclick = () => { S.metric = b.dataset.k; store.set("metric", S.metric); showDetail(type); }; });
  bindChartTips(el);
  $("dclose").onclick = () => { el.hidden = true; S.detail = null; history.replaceState(null, "", location.pathname); };
  el.querySelectorAll("input[data-m]").forEach((cb) => { cb.onchange = () => { S.show = [...el.querySelectorAll("input[data-m]:checked")].map((x) => x.dataset.m); showDetail(type); }; });
  history.replaceState(null, "", "#" + type);
}
function rows() {
  const q = $("q").value.toLowerCase();
  return D.goods.filter((g) => (!S.cat || (g.cats || []).includes(S.cat)) && (!q || gname(g).toLowerCase().includes(q) || g.name.toLowerCase().includes(q)))
    .map((g) => ({ g, v: view(g) })).filter((r) => r.v)
    .sort((a, b) => { const k = S.sort;
      if (k === "name") return gname(a.g).localeCompare(gname(b.g), lang);
      return ((b.v[k] ?? -1e18) - (a.v[k] ?? -1e18)); });
}
function renderList() {
  const rs = rows(), cmp = $("cmp").checked, t = tr();
  if (S.view === "cards") {
    $("list").innerHTML = `<div class="cards">${rs.map(({ g, v }) => `<div class="card" data-t="${esc(g.type)}"><div class="top">${goodIcon(g, 48)}<span>${esc(gname(g))}</span></div>
      <div class="price">${money(v.price)}</div><div>${delta(v.d1, v.price)} <span class="muted">24h</span></div>${spark(v.pts, 200, 34)}
      ${cmp && v.spread != null ? `<div class="muted">▼ ${esc(mlab(v.cheap[0]))} ${money(v.cheap[1])} · ▲ ${esc(mlab(v.dear[0]))} ${money(v.dear[1])}</div>` : ""}</div>`).join("")}</div>`;
  } else if (cmp) {
    $("list").innerHTML = `<table><thead><tr>${t.cmpCols.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${rs.map(({ g, v }) =>
      `<tr data-t="${esc(g.type)}"><td class="name">${goodIcon(g, 44)}${esc(gname(g))}</td><td>${esc(mlab(v.cheap[0]))} · <b>${money(v.cheap[1])}</b></td>
      <td>${esc(mlab(v.dear[0]))} · <b>${money(v.dear[1])}</b></td><td>${v.spread != null ? money(v.spread) + ` (${((v.spread / v.cheap[1]) * 100).toFixed(0)}%)` : "—"}</td></tr>`).join("")}</tbody></table>`;
  } else {
    $("list").innerHTML = `<table><thead><tr>${t.cols.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${rs.map(({ g, v }) =>
      `<tr data-t="${esc(g.type)}"><td class="name">${goodIcon(g, 44)}${esc(gname(g))}</td><td><b>${money(v.price)}</b></td><td>${delta(v.d1, v.price)}</td>
      <td>${delta(v.d7, v.price)}</td><td>${money(v.min7)}</td><td>${money(v.max7)}</td><td>${money(v.demand)} ${dtrend(v.dpts)}</td><td>${spark(v.pts)}</td></tr>`).join("")}</tbody></table>`;
  }
  $("list").querySelectorAll("[data-t]").forEach((el) => { el.onclick = () => { showDetail(el.dataset.t); window.scrollTo({ top: 0, behavior: "smooth" }); closeMenu(); }; });
}
function renderCats() {
  const n = (c) => D.goods.filter((g) => (g.cats || []).includes(c) && view(g)).length;
  const item = (c, label, count, icon) => `<button class="cat ${S.cat === c ? "on" : ""}" data-c="${c}">${icon}<span>${esc(label)}</span><span class="n">${count}</span></button>`;
  $("cats").innerHTML = item("", tr().all, D.goods.filter((g) => view(g)).length, iconRef(I.stub, 30)) +
    L.groups.map(([id, ru, en, cats]) => { const open = store.get("grp_" + id, "1") === "1" || cats.includes(S.cat);
      return `<details class="grp" data-g="${id}" ${open ? "open" : ""}><summary>${esc(lang === "en" ? en : ru)}</summary>${cats.map((c) => item(c, cname(c), n(c), catIcon(c, 30))).join("")}</details>`; }).join("");
  $("cats").querySelectorAll(".cat").forEach((b) => { b.onclick = () => { S.cat = b.dataset.c; renderCats(); renderList(); closeMenu(); }; });
  $("cats").querySelectorAll("details").forEach((d) => { d.ontoggle = () => store.set("grp_" + d.dataset.g, d.open ? "1" : "0"); });
}
function applyLang() {
  const t = tr();
  document.documentElement.lang = lang;
  document.title = t.title;
  $("h-title").textContent = t.title;
  $("h-desc").textContent = t.desc(contName($("cont").value));
  $("h-meta").textContent = t.meta(D.goods.filter((g) => view(g)).length, contMarkets().length, dt(D.generated));
  $("q").placeholder = t.search; $("cmp-l").textContent = t.compare; $("foot").textContent = t.foot;
  $("sort").innerHTML = Object.entries(t.sort).map(([k, v]) => `<option value="${k}" ${S.sort === k ? "selected" : ""}>${v}</option>`).join("");
  const cur = $("mkt").value;
  $("mkt").innerHTML = `<option value="">${t.mktAvg}</option>` + contMarkets().map((m) => `<option value="${esc(m)}" ${m === cur ? "selected" : ""}>${esc(mlab(m))}</option>`).join("");
  document.querySelectorAll("#lang button").forEach((b) => b.classList.toggle("on", b.dataset.l === lang));
  document.querySelectorAll("#viewsel button").forEach((b) => b.classList.toggle("on", b.dataset.v === S.view));
  renderCats(); renderList();
  if (S.detail) showDetail(S.detail);
}
const closeMenu = () => { $("side").classList.remove("open"); $("shade").classList.remove("open"); };
async function main() {
  const theme = store.get("theme", matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
  document.documentElement.classList.toggle("light", theme === "light");
  lang = store.get("lang", (navigator.language || "en").toLowerCase().startsWith("ru") ? "ru" : "en");
  [D, I, L] = await Promise.all(["data/prices.json", "assets/icons.json", "i18n.json"].map((u) => fetch(u, { cache: "no-cache" }).then((r) => r.json())));
  const conts = Object.keys(D.continents);
  $("cont").innerHTML = conts.map((c) => `<option value="${esc(c)}">${esc(D.continents[c][lang] || c)}</option>`).join("");
  $("cont").style.display = conts.length > 1 ? "" : "none";
  $("theme").onclick = () => { const l = !document.documentElement.classList.contains("light"); document.documentElement.classList.toggle("light", l); store.set("theme", l ? "light" : "dark"); };
  document.querySelectorAll("#lang button").forEach((b) => { b.onclick = () => { lang = b.dataset.l; store.set("lang", lang); applyLang(); }; });
  document.querySelectorAll("#viewsel button").forEach((b) => { b.onclick = () => { S.view = b.dataset.v; store.set("view", S.view); applyLang(); }; });
  $("q").oninput = renderList; $("cmp").onchange = renderList; $("mkt").onchange = () => { renderList(); if (S.detail) showDetail(S.detail); };
  $("sort").onchange = () => { S.sort = $("sort").value; renderList(); };
  $("cont").onchange = () => { $("mkt").value = ""; applyLang(); };
  $("menu").onclick = () => { $("side").classList.add("open"); $("shade").classList.add("open"); };
  $("shade").onclick = closeMenu;
  applyLang();
  if (location.hash) showDetail(decodeURIComponent(location.hash.slice(1)));
}
main();
