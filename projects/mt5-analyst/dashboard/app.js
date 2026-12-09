"use strict";
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]));
const num = (x, d = 2) => (x === null || x === undefined || Number.isNaN(x)) ? "—" : Number(x).toFixed(d);
const pct = (x, d = 1) => (x === null || x === undefined) ? "—" : (100 * x).toFixed(d) + " %";
const sgn = (x, d = 2) => x === null || x === undefined ? "—" : `<span class="${x >= 0 ? "pos" : "neg"}">${x >= 0 ? "+" : ""}${Number(x).toFixed(d)}</span>`;
// Heure serveur MT5 : les horodatages sont déjà dans le fuseau du serveur -> affichage en UTC
const fmtT = (t) => t ? new Date(t * 1000).toISOString().slice(5, 16).replace("T", " ") : "—";
const ICON_OK = '<svg viewBox="0 0 24 24" class="ok"><path d="M5 12l5 5 9-11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
const ICON_KO = '<svg viewBox="0 0 24 24" class="ko"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';

let STATE = null, CURRENT = null, BT = null, hoverIdx = null;

async function getJSON(url) {
  const r = await fetch(url, {cache: "no-store"});
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
}

/* ---------------------------------------------------------------- connexion */
function renderConn(mt5) {
  const el = $("conn"), acc = mt5 && mt5.account;
  el.classList.toggle("ok", !!(mt5 && mt5.connected));
  el.classList.toggle("real", !!(acc && acc.trade_mode_name === "REAL"));
  if (!mt5 || !mt5.connected) { $("conn-text").textContent = "MT5 déconnecté — " + ((mt5 && mt5.reason) || "en attente"); return; }
  $("conn-text").textContent = `MT5 connecté · ${acc.company || ""} · ${acc.trade_mode_name}` +
    (acc.trade_mode_name === "REAL" ? " (analyse seule)" : "") + ` · ${num(acc.equity)} ${acc.currency}`;
}

function renderTabs() {
  const syms = Object.keys(STATE.symbols || {});
  if (!CURRENT || !syms.includes(CURRENT)) CURRENT = syms[0];
  $("symbols").innerHTML = syms.map((s) => `<button role="tab" aria-selected="${s === CURRENT}" data-s="${esc(s)}">${esc(s)}</button>`).join("");
  $("symbols").querySelectorAll("button").forEach((b) => b.onclick = () => { CURRENT = b.dataset.s; renderAll(); });
}

/* ---------------------------------------------------------------- décision */
function renderDecision(s) {
  const d = s.decision || {};
  $("dec-time").textContent = d.bar_time ? "bougie " + fmtT(d.bar_time) + " (heure serveur)" : "";
  let h = `<div class="action ${esc(d.action)}">${esc(d.action || "—")}</div>`;
  if (d.signal && d.signal !== d.action) h += `<div class="muted">signal brut : ${esc(d.signal)}</div>`;
  if (d.entry != null && (d.action === "ACHAT" || d.action === "VENTE" || d.signal === "ACHAT" || d.signal === "VENTE")) {
    h += `<dl class="levels-grid">
      <dt>Entrée simulée</dt><dd>${num(d.entry)}</dd>
      <dt>Stop Loss</dt><dd class="neg">${num(d.sl)}</dd>
      <dt>Take Profit</dt><dd class="pos">${num(d.tp)}</dd>
      <dt>Risque / rendement</dt><dd>1 : ${num(d.rr)}</dd>
      <dt>Volume simulé</dt><dd>${d.volume ?? "—"}</dd>
      <dt>Risque</dt><dd>${d.risk_money != null ? num(d.risk_money) : "—"}</dd>
      <dt>Confluence</dt><dd>${d.score}/6</dd></dl>`;
    if (d.confirmation) h += `<div class="muted">Confirmation : ${esc(d.confirmation)}</div>`;
    if (d.invalidation) h += `<div class="muted">Invalidation : ${esc(d.invalidation)}</div>`;
  }
  h += `<div class="reason">${esc(d.reason || s.error || "")}</div>`;
  (d.blocked_by || []).forEach((b) => h += `<div class="block">Bloqué : ${esc(b)}</div>`);
  const p = s.view && s.view.probabilities;
  if (p) {
    h += `<div class="reason"><b>Fréquence historique</b> : ${esc(p.status)}`;
    if (p.n) h += ` — ${pct(p.win_rate)} de gains sur ${p.n} trades (IC 95 % ${pct(p.ci95[0], 0)}–${pct(p.ci95[1], 0)})`;
    h += `<br><span class="muted">${esc(p.note || "")}</span></div>`;
  }
  if (s.stale) h += `<div class="block">Données figées (${s.data_age_bars} bougies de retard)</div>`;
  $("decision").innerHTML = h;
  $("checks").innerHTML = (d.checks || []).map((c) =>
    `<li class="${c.core ? "core" : ""}">${c.ok ? ICON_OK : ICON_KO}<span>${esc(c.label)}${c.detail ? `<small>${esc(c.detail)}</small>` : ""}</span></li>`
  ).join("") || '<li class="empty">Pas encore de contrôle (historique insuffisant ou données absentes)</li>';
}

function renderTrend(v) {
  if (!v) { $("trend").innerHTML = '<div class="empty">—</div><div></div>'; return; }
  const ev = v.last_event;
  const rows = [
    ["Prix", num(v.price)], [`Tendance ${STATE.symbols[CURRENT].exec_tf}`, v.trend_exec], [`Biais ${STATE.symbols[CURRENT].htf}`, v.bias_htf],
    ["Dernier événement", ev ? `${ev.kind} ${ev.side > 0 ? "haussier" : "baissier"} (${ev.bars_ago} b.)` : "—"],
    ["RSI 14", num(v.rsi, 1)], ["MACD hist", num(v.macd_hist, 3)], ["EMA20 / EMA50", `${num(v.ema_fast)} / ${num(v.ema_slow)}`],
    ["VWAP", num(v.vwap)], ["ATR 14", num(v.atr)], ["Volatilité (pct ATR)", num(v.atr_pct, 0)],
    ["Volume / moy.", "x" + num(v.vol_ratio)], ["Bollinger", `${num(v.bb_low)} – ${num(v.bb_up)}`],
  ];
  $("trend").innerHTML = rows.map(([k, x]) => `<div>${esc(k)}</div><div>${esc(x)}</div>`).join("");
}

function renderView(v) {
  $("scenarios").innerHTML = v ? v.scenarios.map((s) => `<div class="s ${esc(s.name)}"><h3>${esc(s.name)}</h3>
    <p><b>Déclencheur :</b> ${esc(s.trigger)}</p><p><b>Objectif :</b> ${esc(s.target)}</p><p><b>Invalidation :</b> ${esc(s.invalidation)}</p></div>`).join("") : "";
  $("signals").innerHTML = v && v.signals.length ? v.signals.map((x) => `<li><b>${esc(x.type)}</b><br><span class="muted">${esc(x.detail)}</span></li>`).join("")
    : '<li class="empty">Aucun signal sur les 10 dernières bougies</li>';
  if (!v) { $("levels").innerHTML = ""; return; }
  const row = (lv, cls) => `<tr><td class="${cls}">${num(lv.price)}</td><td>${lv.touches}</td><td>${num(Math.abs(lv.price - v.price))}</td></tr>`;
  $("levels").innerHTML = `<table><thead><tr><th>Niveau</th><th>Contacts</th><th>Distance</th></tr></thead><tbody>
    ${v.levels.resistances.slice().reverse().map((l) => row(l, "neg")).join("")}
    <tr><td colspan="3" class="muted" style="text-align:center">prix ${num(v.price)}</td></tr>
    ${v.levels.supports.map((l) => row(l, "pos")).join("")}</tbody></table>`;
}

function renderPaper(s) {
  const p = s.paper;
  if (!p) { $("paper").innerHTML = ""; $("positions").innerHTML = ""; return; }
  $("paper").innerHTML = [
    ["Capital simulé", num(p.balance)], ["Latent", sgn(p.unrealized)], ["P&L du jour", sgn(p.day_pnl)],
    ["Pertes du jour", p.day_losses], ["Pertes consécutives", p.consecutive_losses],
    ["Risque par trade", num(p.risk_pct_effective) + " %"],
    ["Spread actuel", s.spec ? `${s.spec.spread_points} pts` : "—"], ["Lot min / pas", s.spec ? `${s.spec.volume_min} / ${s.spec.volume_step}` : "—"],
  ].map(([k, x]) => `<div>${esc(k)}</div><div>${x}</div>`).join("");
  const rows = p.open.map((o) => `<tr><td><span class="pill ${o.side > 0 ? "ACHAT" : "VENTE"}">${o.side > 0 ? "ACHAT" : "VENTE"}</span></td>
    <td>${o.volume}</td><td>${num(o.entry)}</td><td class="neg">${num(o.sl)}</td><td class="pos">${num(o.tp)}</td><td>${num(o.risk_money)}</td><td>${fmtT(o.open_time)}</td></tr>`).join("");
  const pend = p.pending ? `<p class="muted">Ordre simulé en attente : ${esc(p.pending.decision.action)} à l'ouverture de la prochaine bougie (SL ${num(p.pending.decision.sl)}, TP ${num(p.pending.decision.tp)}).</p>` : "";
  $("positions").innerHTML = (rows ? `<table><thead><tr><th>Sens</th><th>Lots</th><th>Entrée</th><th>SL</th><th>TP</th><th>Risque</th><th>Ouverte</th></tr></thead><tbody>${rows}</tbody></table>`
    : '<div class="empty">Aucune position simulée ouverte</div>') + pend;
}

/* ---------------------------------------------------------------- graphique */
function drawChart() {
  const s = STATE && STATE.symbols[CURRENT];
  const cv = $("chart"), ctx = cv.getContext("2d");
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (!s || !s.chart) { ctx.fillStyle = "#94A3B8"; ctx.fillText("En attente des données MT5…", 20, 30); return; }
  $("chart-title").textContent = `${s.symbol} · ${s.exec_tf} (bougies clôturées)`;
  const c = s.chart, n = c.c.length, padR = 64, padB = 22, plotW = W - padR, plotH = H - padB;
  const dec = s.decision || {}, view = s.view || {};
  const extra = [];
  (s.paper ? s.paper.open : []).forEach((o) => extra.push(o.sl, o.tp, o.entry));
  if (dec.sl != null) extra.push(dec.sl, dec.tp);
  let lo = Math.min(...c.l), hi = Math.max(...c.h);
  extra.filter((x) => x != null && Math.abs(x - c.c[n - 1]) < 4 * (hi - lo)).forEach((x) => { lo = Math.min(lo, x); hi = Math.max(hi, x); });
  const pad = (hi - lo) * 0.06; lo -= pad; hi += pad * 1.6;
  const y = (p) => plotH - (p - lo) / (hi - lo) * plotH;
  const bw = plotW / n, x = (i) => i * bw + bw / 2;
  // grille + axe des prix
  ctx.font = "11px -apple-system,sans-serif"; ctx.textBaseline = "middle";
  for (let k = 0; k < 6; k++) {
    const p = lo + (hi - lo) * k / 6, yy = y(p);
    ctx.strokeStyle = "#1A1E2F"; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(plotW, yy); ctx.stroke();
    ctx.fillStyle = "#94A3B8"; ctx.fillText(p.toFixed(2), plotW + 6, yy);
  }
  for (let i = 0; i < n; i += Math.ceil(n / 6)) { ctx.fillStyle = "#94A3B8"; ctx.fillText(fmtT(c.t[i]).slice(6), x(i) - 14, H - 10); }
  // zones OB / FVG
  (view.zones || []).forEach((z) => {
    const i0 = Math.max(0, z.origin - c.offset);
    ctx.fillStyle = z.side > 0 ? "rgba(34,197,94,.13)" : "rgba(239,68,68,.13)";
    ctx.fillRect(x(i0) - bw / 2, y(z.top), plotW - x(i0) + bw / 2, Math.max(1, y(z.bottom) - y(z.top)));
    ctx.fillStyle = z.side > 0 ? "rgba(34,197,94,.7)" : "rgba(239,68,68,.7)";
    ctx.fillText(z.kind, x(i0), y(z.top) + 7);
  });
  // lignes EMA / VWAP
  const line = (arr, col, breakDays) => { ctx.strokeStyle = col; ctx.lineWidth = 1.4; ctx.beginPath(); let st = false;
    arr.forEach((v, i) => {
      if (v == null) { st = false; return; }
      const newDay = breakDays && i > 0 && fmtT(c.t[i]).slice(0, 5) !== fmtT(c.t[i - 1]).slice(0, 5);
      (st && !newDay) ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v)); st = true;
    }); ctx.stroke(); ctx.lineWidth = 1; };
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, plotW, plotH); ctx.clip();
  line(c.vwap, "#F59E0B", true); line(c.ema, "#A78BFA", false); ctx.restore();
  // bougies
  for (let i = 0; i < n; i++) {
    const up = c.c[i] >= c.o[i]; ctx.strokeStyle = ctx.fillStyle = up ? "#22C55E" : "#EF4444";
    ctx.beginPath(); ctx.moveTo(x(i), y(c.h[i])); ctx.lineTo(x(i), y(c.l[i])); ctx.stroke();
    const top = y(Math.max(c.o[i], c.c[i])), bh = Math.max(1, Math.abs(y(c.o[i]) - y(c.c[i])));
    ctx.fillRect(x(i) - Math.max(1, bw * 0.35), top, Math.max(2, bw * 0.7), bh);
  }
  // niveaux de position / décision
  const hline = (p, col, label, dash) => { if (p == null || p < lo || p > hi) return; ctx.setLineDash(dash || []); ctx.strokeStyle = col;
    ctx.beginPath(); ctx.moveTo(0, y(p)); ctx.lineTo(plotW, y(p)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = col; ctx.fillRect(plotW, y(p) - 8, padR, 16); ctx.fillStyle = "#020617"; ctx.fillText(label, plotW + 4, y(p)); };
  (s.paper ? s.paper.open : []).forEach((o) => { hline(o.entry, "#38BDF8", "E " + num(o.entry)); hline(o.sl, "#EF4444", "SL " + num(o.sl)); hline(o.tp, "#22C55E", "TP " + num(o.tp)); });
  if (dec.sl != null && (s.paper ? !s.paper.open.length : true)) { hline(dec.sl, "#EF4444", "SL " + num(dec.sl), [4, 4]); hline(dec.tp, "#22C55E", "TP " + num(dec.tp), [4, 4]); }
  hline(c.c[n - 1], "#F8FAFC", num(c.c[n - 1]), [2, 3]);
  // réticule
  if (hoverIdx != null && hoverIdx < n) {
    ctx.strokeStyle = "rgba(248,250,252,.3)"; ctx.beginPath(); ctx.moveTo(x(hoverIdx), 0); ctx.lineTo(x(hoverIdx), plotH); ctx.stroke();
  }
  drawChart.geom = {bw, n, plotW};
}

$("chart").addEventListener("mousemove", (e) => {
  const g = drawChart.geom, s = STATE && STATE.symbols[CURRENT]; if (!g || !s || !s.chart) return;
  const r = e.target.getBoundingClientRect(), i = Math.floor((e.clientX - r.left) / g.bw);
  if (i < 0 || i >= g.n) { $("tip").hidden = true; hoverIdx = null; drawChart(); return; }
  hoverIdx = i; const c = s.chart, tip = $("tip");
  tip.innerHTML = `${fmtT(c.t[i])}<br>O ${num(c.o[i])} H ${num(c.h[i])} L ${num(c.l[i])} C ${num(c.c[i])}`;
  tip.hidden = false; tip.style.left = Math.min(e.clientX - r.left + 12, r.width - 190) + "px"; tip.style.top = (e.clientY - r.top + 12) + "px";
  drawChart();
});
$("chart").addEventListener("mouseleave", () => { hoverIdx = null; $("tip").hidden = true; drawChart(); });
window.addEventListener("resize", () => drawChart());

/* ---------------------------------------------------------------- backtest, historique, journal */
function renderBacktest() {
  if (!BT || BT.error) { $("backtest").innerHTML = `<div class="empty">${esc((BT && BT.error) || "Aucun backtest")}</div>`; $("bt-info").textContent = ""; return; }
  const a = BT.analysis;
  $("bt-info").textContent = `${BT.symbol} ${BT.exec_tf}/${BT.htf} · ${BT.strategy} · capital ${BT.equity}`;
  const row = (name, m) => !m || !m.trades ? `<tr><td>${name}</td><td colspan="7" class="muted">aucun trade</td></tr>` :
    `<tr><td>${name}</td><td>${m.trades}</td><td>${pct(m.win_rate)}</td><td>${m.profit_factor == null ? "—" : num(m.profit_factor)}</td>
     <td>${sgn(m.expectancy_r, 3)} R</td><td>${num(m.max_drawdown_pct, 1)} %</td><td>${sgn(m.net_profit)}</td><td>${num(m.avg_win)} / ${num(m.avg_loss)}</td></tr>`;
  let h = `<table><thead><tr><th>Échantillon</th><th>Trades</th><th>Gain %</th><th>PF</th><th>Espérance</th><th>DD max</th><th>Net</th><th>Moy. gain/perte</th></tr></thead><tbody>
    ${row("Entraînement", a.splits.train.metrics)}${row("Validation", a.splits.validation.metrics)}${row("<b>Test</b>", a.splits.test.metrics)}
    ${row("Achats (tout)", a.by_side.achat)}${row("Ventes (tout)", a.by_side.vente)}</tbody></table>`;
  const blk = Object.entries(a.blocked || {}).map(([k, v]) => `${esc(k)} : ${v}`).join(" · ");
  h += `<p class="muted">Signaux : ${a.signals}${blk ? " · bloqués — " + blk : ""}</p>`;
  if (a.calibration_test && a.calibration_test.length) {
    h += `<table><thead><tr><th>Calibration (test)</th><th>Score</th><th>n</th><th>Gain %</th><th>IC 95 %</th><th>Fiable</th></tr></thead><tbody>` +
      a.calibration_test.map((r) => `<tr><td>${r.side > 0 ? "Achat" : "Vente"}</td><td>${r.score}</td><td>${r.n}</td><td>${pct(r.win_rate)}</td>
      <td>${pct(r.ci95[0], 0)}–${pct(r.ci95[1], 0)}</td><td>${r.reliable ? "oui" : "non (n<30)"}</td></tr>`).join("") + "</tbody></table>";
  }
  $("backtest").innerHTML = h;
}

async function refreshSlow() {
  try {
    const [j, t] = await Promise.all([getJSON("/api/journal"), getJSON("/api/trades")]);
    $("journal").innerHTML = j.length ? `<div class="tbl"><table><thead><tr><th>Bougie</th><th>Symbole</th><th>Décision</th><th>Entrée</th><th>SL</th><th>TP</th><th>R/R</th><th>Score</th><th>Motif</th></tr></thead><tbody>` +
      j.map((r) => `<tr><td>${fmtT(r.bar_time)}</td><td>${esc(r.symbol)}</td><td><span class="pill ${esc(r.action)}">${esc(r.action)}</span></td>
      <td>${num(r.entry)}</td><td>${num(r.sl)}</td><td>${num(r.tp)}</td><td>${num(r.rr)}</td><td>${r.score}</td>
      <td style="text-align:left;white-space:normal">${esc(r.reason)}${r.blocked_by.length ? " — " + esc(r.blocked_by.join(" ; ")) : ""}</td></tr>`).join("") + "</tbody></table></div>"
      : '<div class="empty">Aucune décision enregistrée</div>';
    $("trades").innerHTML = t.length ? `<div class="tbl"><table><thead><tr><th>Clôture</th><th>Sens</th><th>Lots</th><th>Entrée</th><th>Sortie</th><th>Motif</th><th>R</th><th>P&L</th></tr></thead><tbody>` +
      t.map((r) => `<tr><td>${fmtT(r.close_time)}</td><td>${r.side > 0 ? "Achat" : "Vente"}</td><td>${r.volume}</td><td>${num(r.entry)}</td>
      <td>${num(r.exit)}</td><td>${esc(r.close_reason)}</td><td>${sgn(r.r_multiple)}</td><td>${sgn(r.pnl)}</td></tr>`).join("") + "</tbody></table></div>"
      : '<div class="empty">Aucun trade simulé clôturé</div>';
  } catch (e) { console.error(e); }
  try { BT = await getJSON("/api/backtest"); } catch (e) { BT = {error: "Aucun backtest. Lance : python -m analyst backtest"}; }
  renderBacktest();
}

function renderAll() {
  if (!STATE) return;
  renderConn(STATE.mt5); renderTabs();
  const s = STATE.symbols[CURRENT];
  if (!s) return;
  renderDecision(s); renderTrend(s.view); renderView(s.view); renderPaper(s); drawChart();
}

async function refresh() {
  try { STATE = await getJSON("/api/state"); renderAll(); }
  catch (e) { $("conn").classList.remove("ok"); $("conn-text").textContent = "Moteur injoignable (python -m analyst run)"; }
}

refresh(); refreshSlow();
setInterval(refresh, 3000); setInterval(refreshSlow, 15000);
