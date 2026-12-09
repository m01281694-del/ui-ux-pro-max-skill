"""Backtest événementiel : même Analyzer, même PaperBroker, même RiskManager qu'en direct.

Découpage chronologique train / validation / test. Les règles sont causales, donc un
seul passage sur tout l'historique suffit ; chaque trade est attribué au segment de sa
date d'entrée. L'optimisation ne regarde QUE le segment train ; la validation sert à
accepter ou refuser ; le test n'est lu qu'une fois, pour le rapport.
"""
from __future__ import annotations

import itertools
import json
import math
import time
from dataclasses import asdict, replace
from pathlib import Path

import numpy as np
import pandas as pd

from .config import RiskParams, StrategyParams
from .data import SymbolSpec
from .paper import PaperBroker
from .risk import RiskManager, size_position
from .signals import BUY, SELL, Analyzer

SPLITS = (("train", 0.6), ("validation", 0.2), ("test", 0.2))


def simulate(exec_df: pd.DataFrame, htf_df: pd.DataFrame, spec: SymbolSpec, strat: StrategyParams,
             risk: RiskParams, start_equity: float, exec_tf: str = "M5", htf: str = "H1") -> dict:
    an = Analyzer(exec_df, htf_df, strat, exec_tf, htf)
    d = an.df
    o, h, l, c = an.o, an.h, an.l, an.c
    times = d["time"].to_numpy()
    spreads = d["spread"].to_numpy(dtype=float)
    days = d["dt"].dt.strftime("%Y-%m-%d").to_numpy()
    atr = d["atr"].to_numpy()
    atr_pct = d["atr_pct"].to_numpy()
    broker = PaperBroker(spec, start_equity, risk.commission_per_lot)
    rm = RiskManager(risk)
    pending, pending_exit = None, {}
    meta, blocked, signals = {}, {}, 0
    equity_curve = []
    for t in range(len(d)):
        an.step(t)
        rm.new_day_if_needed(days[t], broker.balance)
        for pos in list(broker.open):  # sorties d'invalidation décidées à t-1
            if pos.id in pending_exit:
                price = o[t] if pos.side == 1 else o[t] + spreads[t] * spec.point
                broker.close_position(pos, price, t, int(times[t]), pending_exit.pop(pos.id))
                rm.register_close(pos.pnl)
        if pending is not None:
            dec, vol = pending
            pos = broker.open_position(dec.side, vol, dec.sl, dec.tp, t, int(times[t]), o[t], spreads[t],
                                       dec.score, dec.reason)
            meta[pos.id] = {"score": dec.score, "rr_planned": dec.rr, "decision_index": dec.bar_index}
            pending = None
        for pos in broker.on_bar(t, int(times[t]), o[t], h[t], l[t], c[t], spreads[t], strat.max_hold_bars):
            rm.register_close(pos.pnl)
        for pos in broker.open:
            why = an.exit_signal(t, pos.side)
            if why:
                pending_exit[pos.id] = why
        dec = an.evaluate(t)
        if dec.action in (BUY, SELL) and t + 1 < len(d):
            signals += 1
            open_sym = len(broker.open)
            blocks = rm.pre_trade_blocks(equity=broker.balance, open_risk_money=broker.open_risk_money(),
                                         open_on_symbol=open_sym, spread_price=spreads[t] * spec.point,
                                         atr=float(atr[t]), atr_pct=None if np.isnan(atr_pct[t]) else float(atr_pct[t]))
            size = size_position(broker.balance, rm.effective_risk_pct(), spec, dec.entry, dec.sl)
            if size["blocked"]:
                blocks.append("Lot minimum > risque autorisé" if "Lot minimum" in size["blocked"] else size["blocked"])
            if blocks:
                for b in blocks:
                    key = b.split("(")[0].strip()
                    blocked[key] = blocked.get(key, 0) + 1
            else:
                pending = (dec, size["volume"])
        if t % 50 == 0 or t == len(d) - 1:
            equity_curve.append([int(times[t]), round(broker.balance, 2)])
    for pos in list(broker.open):  # fin des données : clôture au dernier prix
        broker.close_position(pos, c[-1] if pos.side == 1 else c[-1] + spreads[-1] * spec.point,
                              len(d) - 1, int(times[-1]), "Fin des données")
    trades = []
    for p in broker.closed:
        row = p.to_dict()
        row.update(meta.get(p.id, {}))
        trades.append(row)
    return {"trades": trades, "blocked": blocked, "signals": signals, "equity_curve": equity_curve,
            "final_balance": broker.balance, "bars": len(d)}


def split_bounds(exec_df: pd.DataFrame, warmup: int) -> dict:
    times = exec_df["time"].to_numpy()
    start = min(warmup, len(times) - 1)
    usable = len(times) - start
    bounds, cur = {}, start
    for name, frac in SPLITS:
        end = len(times) if name == SPLITS[-1][0] else cur + int(usable * frac)
        bounds[name] = (int(times[cur]), int(times[end - 1]))
        cur = end
    return bounds


def wilson(wins: int, n: int, z: float = 1.96) -> tuple[float, float]:
    if n == 0:
        return (0.0, 0.0)
    ph = wins / n
    den = 1 + z * z / n
    centre = (ph + z * z / (2 * n)) / den
    half = z * math.sqrt(ph * (1 - ph) / n + z * z / (4 * n * n)) / den
    return (max(0.0, centre - half), min(1.0, centre + half))


def metrics(trades: list[dict], start_equity: float) -> dict:
    n = len(trades)
    if n == 0:
        return {"trades": 0}
    pnl = np.array([t["pnl"] for t in trades])
    rr = np.array([t["r_multiple"] for t in trades])
    wins, losses = pnl[pnl > 0], pnl[pnl <= 0]
    eq = start_equity + np.cumsum(pnl)
    peak = np.maximum.accumulate(np.concatenate([[start_equity], eq]))[1:]
    dd = (peak - eq) / peak
    lo, hi = wilson(len(wins), n)
    return {
        "trades": n,
        "wins": int(len(wins)), "losses": int(len(losses)),
        "win_rate": len(wins) / n, "win_rate_ci95": [lo, hi],
        "gross_profit": float(wins.sum()), "gross_loss": float(losses.sum()),
        "net_profit": float(pnl.sum()),
        "profit_factor": float(wins.sum() / -losses.sum()) if losses.sum() < 0 else None,
        "expectancy_money": float(pnl.mean()), "expectancy_r": float(rr.mean()),
        "avg_win": float(wins.mean()) if len(wins) else 0.0,
        "avg_loss": float(losses.mean()) if len(losses) else 0.0,
        "max_drawdown_pct": float(dd.max() * 100),
        "best_r": float(rr.max()), "worst_r": float(rr.min()),
    }


def calibration(trades: list[dict]) -> list[dict]:
    """Fréquence de gain observée par (sens, score de confluence). Ce n'est pas une prédiction."""
    groups: dict = {}
    for t in trades:
        k = (t["side"], t.get("score", 0))
        g = groups.setdefault(k, [0, 0])
        g[0] += 1
        g[1] += 1 if t["pnl"] > 0 else 0
    out = []
    for (side, score), (n, w) in sorted(groups.items()):
        lo, hi = wilson(w, n)
        out.append({"side": side, "score": score, "n": n, "wins": w, "win_rate": w / n, "ci95": [lo, hi],
                    "reliable": n >= 30})
    return out


def analyse_run(run: dict, exec_df: pd.DataFrame, strat: StrategyParams, start_equity: float) -> dict:
    bounds = split_bounds(exec_df, strat.warmup_bars)
    by_split = {}
    for name, (a, b) in bounds.items():
        tr = [t for t in run["trades"] if a <= t["open_time"] <= b]
        by_split[name] = {"from": a, "to": b, "metrics": metrics(tr, start_equity)}
    test_tr = [t for t in run["trades"] if bounds["test"][0] <= t["open_time"] <= bounds["test"][1]]
    return {
        "splits": by_split,
        "all": metrics(run["trades"], start_equity),
        "by_side": {s: metrics([t for t in run["trades"] if t["side"] == v], start_equity)
                    for s, v in (("achat", 1), ("vente", -1))},
        "calibration_test": calibration(test_tr),
        "blocked": run["blocked"], "signals": run["signals"],
    }


def optimize(exec_df, htf_df, spec, base: StrategyParams, risk: RiskParams, start_equity: float,
             exec_tf: str, htf: str, grid: dict | None = None, min_trades: int = 30) -> dict:
    """Recherche sur le TRAIN uniquement, puis contrôle sur la VALIDATION."""
    grid = grid or {"min_confluence": [1, 2, 3, 4], "min_rr": [1.5, 2.0, 2.5]}
    bounds = split_bounds(exec_df, base.warmup_bars)
    results = []
    keys = list(grid)
    for combo in itertools.product(*(grid[k] for k in keys)):
        params = replace(base, **dict(zip(keys, combo)))
        run = simulate(exec_df, htf_df, spec, params, risk, start_equity, exec_tf, htf)
        sel = lambda name: [t for t in run["trades"] if bounds[name][0] <= t["open_time"] <= bounds[name][1]]
        results.append({"params": dict(zip(keys, combo)), "train": metrics(sel("train"), start_equity),
                        "validation": metrics(sel("validation"), start_equity)})
    eligible = [r for r in results if r["train"].get("trades", 0) >= min_trades]
    best = max(eligible, key=lambda r: r["train"]["expectancy_r"]) if eligible else None
    accepted = bool(best and best["validation"].get("trades", 0) >= 20 and best["validation"]["expectancy_r"] > 0)
    return {"grid": grid, "results": results, "best": best, "accepted": accepted,
            "rule": "meilleure espérance (R) sur train avec >= 30 trades ; acceptée si validation >= 20 trades et espérance > 0"}


def save_report(report: dict, data_dir: str | Path, name: str) -> Path:
    out = Path(data_dir) / "reports"
    out.mkdir(parents=True, exist_ok=True)
    path = out / f"{name}_{time.strftime('%Y%m%d_%H%M%S')}.json"
    txt = json.dumps(report, ensure_ascii=False, indent=1, default=float)
    path.write_text(txt, encoding="utf-8")
    (out / "latest.json").write_text(txt, encoding="utf-8")
    return path


def calibration_lookup(report: dict | None, side: int, score: int, symbol: str | None = None,
                       exec_tf: str | None = None) -> dict:
    if not report:
        return {"status": "non calibré", "note": "Aucun backtest disponible"}
    if (symbol and report.get("symbol") != symbol) or (exec_tf and report.get("exec_tf") != exec_tf):
        return {"status": "non calibré", "note": f"Le dernier backtest porte sur {report.get('symbol')} {report.get('exec_tf')}"}
    for row in report.get("analysis", {}).get("calibration_test", []):
        if row["side"] == side and row["score"] == score:
            status = "calibré" if row["reliable"] else "échantillon insuffisant"
            return {"status": status, "n": row["n"], "win_rate": row["win_rate"], "ci95": row["ci95"],
                    "note": "Fréquence observée sur l'échantillon de TEST, pas une prédiction"}
    return {"status": "non calibré", "note": "Aucun trade de ce type dans l'échantillon de test"}
