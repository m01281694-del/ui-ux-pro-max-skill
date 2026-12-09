"""Stratégie A : continuation SMC confirmée multi-timeframe, plus lecture du marché (scénarios).

Règles (toutes obligatoires pour ACHAT ; miroir exact pour VENTE) :
  1. Biais de l'unité supérieure haussier : structure haussière ET clôture > EMA50.
  2. Structure d'exécution haussière, avec un BOS/CHoCH haussier récent.
  3. Retour du prix dans une zone de demande active (OB ou FVG) issue de cette impulsion,
     sans clôture sous la zone.
  4. Bougie de rejet : clôture haussière dans la moitié haute de la bougie.
  5. Au moins `min_confluence` confirmations secondaires sur 6 : RSI dans [40,70],
     histogramme MACD en hausse, clôture > VWAP, clôture > EMA50, sweep d'un creux
     récent, volume > moyenne 20.
  6. Stop sous la zone (marge 0,2 ATR), entre 0,5 et 3 ATR ; objectif = prochain sommet
     de liquidité ; R/R >= min_rr, sinon pas de trade.
Ces règles sont les miennes : elles ne sont déduites d'aucune vidéo.
"""
from __future__ import annotations

from dataclasses import asdict, dataclass, field

import numpy as np
import pandas as pd

from .config import TF_MINUTES, StrategyParams
from .indicators import add_all, ema
from .structure import StructureTracker, Zone

BUY, SELL, WAIT, EXIT = "ACHAT", "VENTE", "ATTENTE", "SORTIE"


@dataclass
class Decision:
    action: str
    bar_index: int
    bar_time: int
    side: int = 0
    entry: float | None = None
    sl: float | None = None
    tp: float | None = None
    rr: float | None = None
    score: int = 0
    reason: str = ""
    checks: list = field(default_factory=list)
    confirmation: str = ""
    invalidation: str = ""
    zone: dict | None = None
    blocked_by: list = field(default_factory=list)
    volume: float | None = None
    risk_money: float | None = None

    def to_dict(self) -> dict:
        return asdict(self)


def htf_bias(exec_df: pd.DataFrame, htf_df: pd.DataFrame, exec_tf: str, htf: str,
             params: StrategyParams) -> np.ndarray:
    """Biais de l'unité supérieure pour chaque bougie d'exécution.

    Seules les bougies HTF *clôturées* avant la clôture de la bougie d'exécution sont utilisées.
    """
    hd = add_all(htf_df)
    trk = StructureTracker(hd["open"], hd["high"], hd["low"], hd["close"], hd["atr"],
                           k=params.swing_lookback, min_fvg_atr=params.min_fvg_atr)
    trend = np.zeros(len(hd), dtype=int)
    for t in range(len(hd)):
        trk.step(t)
        trend[t] = trk.trend
    e = ema(hd["close"], params.htf_ema).to_numpy()
    c = hd["close"].to_numpy()
    bias = np.where((trend == 1) & (c > e), 1, np.where((trend == -1) & (c < e), -1, 0))
    htf_close = hd["time"].to_numpy() + TF_MINUTES[htf] * 60
    exec_close = exec_df["time"].to_numpy() + TF_MINUTES[exec_tf] * 60
    pos = np.searchsorted(htf_close, exec_close, side="right") - 1
    return np.where(pos >= 0, bias[np.clip(pos, 0, None)], 0)


class Analyzer:
    """Rejoue les bougies une à une. Même code en backtest et en direct."""

    def __init__(self, exec_df: pd.DataFrame, htf_df: pd.DataFrame, params: StrategyParams,
                 exec_tf: str = "M5", htf: str = "H1"):
        self.p = params
        self.exec_tf, self.htf = exec_tf, htf
        self.df = add_all(exec_df).reset_index(drop=True)
        self.bias = htf_bias(self.df, htf_df, exec_tf, htf, params)
        d = self.df
        self.o, self.h, self.l, self.c = (d[k].to_numpy() for k in ("open", "high", "low", "close"))
        self.tracker = StructureTracker(self.o, self.h, self.l, self.c, d["atr"].to_numpy(),
                                        k=params.swing_lookback, min_fvg_atr=params.min_fvg_atr)

    def __len__(self) -> int:
        return len(self.df)

    def step(self, t: int) -> None:
        self.tracker.step(t)

    def run_to(self, t: int) -> None:
        self.tracker.run_to(t)

    # ---------------------------------------------------------------- décision
    def evaluate(self, t: int) -> Decision:
        if t != self.tracker.t:
            raise ValueError("evaluate(t) exige que le tracker soit exactement à t")
        row = self.df.iloc[t]
        base = Decision(WAIT, t, int(row["time"]))
        needed = ["atr", "rsi", "macd_hist", "ema_slow", "vwap", "vol_ratio"]
        if t < self.p.warmup_bars or row[needed].isna().any() or t < 1:
            base.reason = "Historique insuffisant pour calculer les indicateurs"
            return base
        longd = self._side(t, +1)
        shortd = self._side(t, -1)
        if longd.action == BUY and shortd.action == SELL:
            base.reason = "Signaux contradictoires achat/vente : abstention"
            base.checks = longd.checks + shortd.checks
            return base
        if longd.action == BUY:
            return longd
        if shortd.action == SELL:
            return shortd
        best = longd if longd.score >= shortd.score else shortd
        best.action, best.side = WAIT, 0
        best.entry = best.sl = best.tp = best.rr = None
        return best

    def _side(self, t: int, side: int) -> Decision:
        p, trk, row = self.p, self.tracker, self.df.iloc[t]
        o, h, l, c = self.o[t], self.h[t], self.l[t], self.c[t]
        atr = float(row["atr"])
        name = "haussier" if side == 1 else "baissier"
        d = Decision(BUY if side == 1 else SELL, t, int(row["time"]), side=side)
        checks = []

        def chk(label: str, ok: bool, detail: str = "", core: bool = True):
            checks.append({"label": label, "ok": bool(ok), "detail": detail, "core": core})
            return bool(ok)

        ok1 = chk(f"Biais {self.htf} {name}", self.bias[t] == side,
                  {1: "haussier", -1: "baissier", 0: "neutre"}[int(self.bias[t])])
        ev = trk.last_event()
        recent = ev is not None and ev.side == side and trk.trend == side and t - ev.idx <= p.structure_recent_bars
        ok2 = chk(f"Structure {self.exec_tf} {name} récente", recent,
                  f"{ev.kind} il y a {t - ev.idx} bougies" if ev else "aucun BOS/CHoCH")
        zone: Zone | None = None
        if ev is not None and recent:
            cands = [z for z in trk.active_zones(side)
                     if z.known >= ev.idx - p.structure_recent_bars and z.known < t
                     and ((l <= z.top and c > z.bottom) if side == 1 else (h >= z.bottom and c < z.top))]
            zone = max(cands, key=lambda z: z.known) if cands else None
        ok3 = chk("Retour dans une zone " + ("de demande" if side == 1 else "d'offre"), zone is not None,
                  f"{zone.kind} {zone.bottom:.2f}-{zone.top:.2f}" if zone else "aucune zone touchée")
        rng = max(h - l, 1e-12)
        rejet = (c > o and (c - l) / rng >= 0.5) if side == 1 else (c < o and (h - c) / rng >= 0.5)
        ok4 = chk("Bougie de rejet", rejet)

        sweep_recent = any(s.side == side and t - s.idx <= 12 for s in trk.sweeps[-10:])
        rsi = float(row["rsi"])
        hist_now, hist_prev = float(row["macd_hist"]), float(self.df["macd_hist"].iloc[t - 1])
        conf = [
            chk("RSI dans la zone saine", p.rsi_long_min <= rsi <= p.rsi_long_max if side == 1
                else p.rsi_short_min <= rsi <= p.rsi_short_max, f"RSI {rsi:.1f}", core=False),
            chk("Momentum MACD", hist_now > hist_prev if side == 1 else hist_now < hist_prev,
                f"hist {hist_prev:.3f} -> {hist_now:.3f}", core=False),
            chk("Position vs VWAP", c > row["vwap"] if side == 1 else c < row["vwap"], f"VWAP {row['vwap']:.2f}", core=False),
            chk("Position vs EMA50", c > row["ema_slow"] if side == 1 else c < row["ema_slow"], f"EMA50 {row['ema_slow']:.2f}", core=False),
            chk("Sweep de liquidité récent", sweep_recent, core=False),
            chk("Volume supérieur à la moyenne", row["vol_ratio"] >= 1.0, f"x{row['vol_ratio']:.2f}", core=False),
        ]
        d.score = int(sum(conf))
        d.checks = checks
        core_ok = ok1 and ok2 and ok3 and ok4
        if not core_ok:
            d.action = WAIT
            missing = [f"{x['label'].lower()} (actuel : {x['detail']})" if x["detail"] else x["label"].lower()
                       for x in checks if x["core"] and not x["ok"]]
            d.reason = f"Pas de {'vente' if side == -1 else 'achat'} : il manque " + " ; ".join(missing)
            return d
        if d.score < p.min_confluence:
            d.action = WAIT
            d.reason = f"Confirmations insuffisantes ({d.score}/{len(conf)}, minimum {p.min_confluence})"
            return d

        entry = float(c)
        if side == 1:
            sl = min(zone.bottom, l) - p.sl_buffer_atr * atr
            targets = [s.price for s in trk.swings_above(entry)]
        else:
            sl = max(zone.top, h) + p.sl_buffer_atr * atr
            targets = [s.price for s in trk.swings_below(entry)]
        risk = abs(entry - sl)
        if risk < p.min_sl_atr * atr or risk > p.max_sl_atr * atr:
            d.action = WAIT
            d.reason = f"Stop hors limites ({risk / atr:.2f} ATR, autorisé {p.min_sl_atr}-{p.max_sl_atr})"
            return d
        if targets:
            tp = float(targets[0])
            target_note = "prochaine liquidité"
        else:
            tp = entry + side * p.default_rr_if_no_target * risk
            target_note = f"aucune liquidité visible : {p.default_rr_if_no_target}R"
        rr = abs(tp - entry) / risk
        if rr < p.min_rr:
            d.action = WAIT
            d.reason = f"Objectif trop proche (R/R {rr:.2f} < {p.min_rr})"
            return d
        d.entry, d.sl, d.tp, d.rr = entry, float(sl), float(tp), float(rr)
        d.zone = {"kind": zone.kind, "top": zone.top, "bottom": zone.bottom, "origin": zone.origin}
        d.reason = (f"{ev.kind} {name}, retour dans {zone.kind}, rejet, biais {self.htf} aligné, "
                    f"{d.score} confirmations ; objectif = {target_note}")
        d.confirmation = "Exécution simulée à l'ouverture de la bougie suivante"
        d.invalidation = (f"Clôture {'sous' if side == 1 else 'au-dessus de'} {zone.bottom if side == 1 else zone.top:.2f} "
                          f"ou CHoCH {'baissier' if side == 1 else 'haussier'} en {self.exec_tf}")
        return d

    def exit_signal(self, t: int, side: int) -> str | None:
        """Invalidation : structure opposée cassée à la bougie t."""
        ev = self.tracker.last_event()
        if ev is not None and ev.idx == t and ev.side == -side:
            return f"{ev.kind} {'baissier' if side == 1 else 'haussier'} : scénario invalidé"
        return None

    # ---------------------------------------------------------------- lecture du marché
    def market_view(self, t: int, calibration: dict | None = None) -> dict:
        trk, row = self.tracker, self.df.iloc[t]
        c, atr = float(self.c[t]), float(row["atr"]) if np.isfinite(row["atr"]) else 0.0
        signals = []
        if t >= 3 and atr > 0:
            bodies = self.c[t - 2:t + 1] - self.o[t - 2:t + 1]
            expanding = t >= 5 and row["atr"] > self.df["atr"].iloc[t - 5]
            if (bodies > 0).all() and bodies.sum() > 1.5 * atr and expanding:
                signals.append({"type": "Accélération haussière", "detail": "3 bougies haussières, ATR en expansion"})
            if (bodies < 0).all() and -bodies.sum() > 1.5 * atr and expanding:
                signals.append({"type": "Accélération baissière", "detail": "3 bougies baissières, ATR en expansion"})
        for s in trk.sweeps:
            if t - s.idx <= 10:
                signals.append({"type": "Faux breakout / sweep " + ("haussier" if s.side == 1 else "baissier"),
                                "detail": f"mèche au-delà de {s.level:.2f} puis clôture à l'intérieur"})
        for e in trk.events:
            if t - e.idx <= 10:
                lbl = "Retournement potentiel (CHoCH)" if e.kind == "CHOCH" else "Cassure de structure (BOS)"
                signals.append({"type": f"{lbl} {'haussier' if e.side == 1 else 'baissier'}",
                                "detail": f"clôture au-delà de {e.level:.2f}"})
        sr = trk.support_resistance(c, atr)
        hi = trk.ref_high.price if trk.ref_high and not trk.ref_high.broken else (sr["resistances"][0]["price"] if sr["resistances"] else None)
        lo = trk.ref_low.price if trk.ref_low and not trk.ref_low.broken else (sr["supports"][0]["price"] if sr["supports"] else None)
        gap = 0.5 * atr  # un objectif doit être à au moins 0,5 ATR du déclencheur
        above = [lv["price"] for lv in sr["resistances"] if hi is None or lv["price"] > hi + gap]
        below = [lv["price"] for lv in sr["supports"] if lo is None or lv["price"] < lo - gap]
        scen = []
        if hi is not None:
            scen.append({"name": "Haussier", "trigger": f"Clôture {self.exec_tf} au-dessus de {hi:.2f}",
                         "target": f"{above[0]:.2f}" if above else f"{hi + 2 * atr:.2f} (2 ATR, pas de niveau visible)",
                         "invalidation": f"Clôture sous {lo:.2f}" if lo is not None else "—"})
        if lo is not None:
            scen.append({"name": "Baissier", "trigger": f"Clôture {self.exec_tf} sous {lo:.2f}",
                         "target": f"{below[0]:.2f}" if below else f"{lo - 2 * atr:.2f} (2 ATR, pas de niveau visible)",
                         "invalidation": f"Clôture au-dessus de {hi:.2f}" if hi is not None else "—"})
        scen.append({"name": "Neutre", "trigger": f"Prix entre {lo:.2f} et {hi:.2f}" if hi and lo else "Pas de range défini",
                     "target": "Aucune position : attendre une cassure clôturée", "invalidation": "Clôture hors du range"})
        ev = trk.last_event()
        return {
            "price": c,
            "atr": atr,
            "trend_exec": {1: "haussière", -1: "baissière", 0: "indéfinie"}[trk.trend],
            "bias_htf": {1: "haussier", -1: "baissier", 0: "neutre"}[int(self.bias[t])],
            "last_event": {"kind": ev.kind, "side": ev.side, "level": ev.level, "bars_ago": t - ev.idx} if ev else None,
            "rsi": _f(row["rsi"]), "macd_hist": _f(row["macd_hist"]), "ema_fast": _f(row["ema_fast"]),
            "ema_slow": _f(row["ema_slow"]), "vwap": _f(row["vwap"]), "atr_pct": _f(row["atr_pct"]),
            "vol_ratio": _f(row["vol_ratio"]), "bb_up": _f(row["bb_up"]), "bb_low": _f(row["bb_low"]),
            "signals": signals,
            "levels": sr,
            "scenarios": scen,
            "probabilities": calibration or {"status": "non calibré",
                                             "note": "Lance un backtest : les fréquences viendront de l'échantillon de test."},
            "zones": [{"kind": z.kind, "side": z.side, "top": z.top, "bottom": z.bottom, "origin": z.origin,
                       "touched": z.touched is not None}
                      for z in sorted(trk.active_zones(), key=lambda z: z.known)[-8:] if t - z.known <= 150],
        }


def _f(x) -> float | None:
    try:
        x = float(x)
    except (TypeError, ValueError):
        return None
    return x if np.isfinite(x) else None
