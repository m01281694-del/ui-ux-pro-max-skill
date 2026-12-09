"""Boucle temps réel : lit MT5 (via l'EA), analyse, décide, simule, journalise, publie l'état.

AUCUN ordre n'est envoyé à MT5. Les positions sont simulées par PaperBroker.
"""
from __future__ import annotations

import csv
import json
import threading
import time
import traceback
from dataclasses import asdict
from datetime import datetime, timezone
from pathlib import Path

from .backtest import calibration_lookup
from .config import TF_MINUTES, Config
from .data import Bridge, DataError, SymbolSpec
from .journal import Journal
from .paper import PaperBroker, Position
from .risk import RiskManager, size_position
from .signals import BUY, EXIT, SELL, WAIT, Analyzer


class SymbolRuntime:
    def __init__(self, symbol: str):
        self.symbol = symbol
        self.broker: PaperBroker | None = None
        self.rm: RiskManager | None = None
        self.last_bar_time: int | None = None
        self.pending: dict | None = None        # {"decision": {...}, "volume": x}
        self.pending_exit: dict = {}            # pos id -> raison

    def to_json(self) -> dict:
        b = self.broker
        return {
            "last_bar_time": self.last_bar_time, "pending": self.pending,
            "pending_exit": {str(k): v for k, v in self.pending_exit.items()},
            "balance": b.balance if b else None, "next_id": b._next_id if b else 1,
            "open": [p.to_dict() for p in b.open] if b else [],
            "risk": {k: v for k, v in asdict(self.rm).items() if k not in ("params", "history")} if self.rm else None,
        }


class Engine:
    def __init__(self, cfg: Config):
        self.cfg = cfg
        self.data_dir = Path(cfg.data_dir)
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.bridge = Bridge(cfg.bridge_dir, stale_seconds=max(30.0, 4 * cfg.refresh_seconds))
        self.journal = Journal(self.data_dir / "journal.db")
        self.state_file = self.data_dir / "paper_state.json"
        self.rt = {s: SymbolRuntime(s) for s in cfg.symbols}
        self.state: dict = {"started_at": time.time(), "symbols": {}, "mt5": {}, "mode": "PAPER"}
        self.lock = threading.Lock()
        self.stop_event = threading.Event()
        self.report = self._load_report()
        self._restore()

    # ------------------------------------------------------------ persistance
    def _load_report(self) -> dict | None:
        p = self.data_dir / "reports" / "latest.json"
        return json.loads(p.read_text(encoding="utf-8")) if p.exists() else None

    def _restore(self) -> None:
        if not self.state_file.exists():
            return
        saved = json.loads(self.state_file.read_text(encoding="utf-8"))
        for sym, s in saved.items():
            if sym not in self.rt or s.get("balance") is None:
                continue
            rt = self.rt[sym]
            rt.last_bar_time, rt.pending = s["last_bar_time"], s["pending"]
            rt.pending_exit = {int(k): v for k, v in s.get("pending_exit", {}).items()}
            rt._restore_balance, rt._restore_open = s["balance"], s["open"]
            rt._restore_next_id, rt._restore_risk = s.get("next_id", 1), s.get("risk")

    def _persist(self) -> None:
        tmp = self.state_file.with_suffix(".tmp")
        tmp.write_text(json.dumps({s: r.to_json() for s, r in self.rt.items()}, ensure_ascii=False, default=float),
                       encoding="utf-8")
        tmp.replace(self.state_file)

    def _init_runtime(self, rt: SymbolRuntime, spec: SymbolSpec, account: dict) -> None:
        if rt.broker is not None:
            rt.broker.spec = spec  # specs à jour (tick_value varie avec le taux de change)
            return
        start = self.cfg.paper_start_equity or float(account.get("equity") or 10000.0)
        rt.broker = PaperBroker(spec, getattr(rt, "_restore_balance", start), self.cfg.risk.commission_per_lot)
        rt.rm = RiskManager(self.cfg.risk)
        if hasattr(rt, "_restore_open"):
            rt.broker.open = [Position(**p) for p in rt._restore_open]
            rt.broker._next_id = rt._restore_next_id
            for k, v in (rt._restore_risk or {}).items():
                setattr(rt.rm, k, v)

    def _news_block(self, server_ts: int) -> str | None:
        path = self.data_dir / "news_blackout.csv"
        if not path.exists():
            return None
        with path.open(encoding="utf-8") as f:
            for row in csv.DictReader(f):
                try:  # heure serveur MT5, comme les horodatages des bougies
                    a = _server_ts(row["start"])
                    b = _server_ts(row["end"])
                except (KeyError, ValueError):
                    continue
                if a <= server_ts <= b:
                    return f"Annonce économique : {row.get('label', '').strip() or 'fenêtre bloquée'}"
        return None

    # ------------------------------------------------------------ cycle
    def cycle(self) -> None:
        status = self.bridge.status()
        with self.lock:
            self.state["mt5"] = status
            self.state["updated_at"] = time.time()
        for sym, rt in self.rt.items():
            try:
                sym_state = self._cycle_symbol(rt, status)
            except DataError as e:
                sym_state = {"ok": False, "error": str(e), "decision": {"action": WAIT, "reason": f"Données indisponibles : {e}"}}
                self.bridge.write_analysis(sym, f"MT5 ANALYST - {sym}\nATTENTE : donnees indisponibles\n{e}")
            except Exception as e:  # ne jamais planter la boucle
                sym_state = {"ok": False, "error": f"{type(e).__name__}: {e}", "trace": traceback.format_exc(limit=3),
                             "decision": {"action": WAIT, "reason": "Erreur interne : aucune décision"}}
            with self.lock:
                self.state["symbols"][sym] = sym_state
        self._persist()

    def _cycle_symbol(self, rt: SymbolRuntime, status: dict) -> dict:
        cfg, sym = self.cfg, rt.symbol
        if not status["connected"]:
            raise DataError(status["reason"])
        spec = self.bridge.spec(sym)
        ex = self.bridge.bars(sym, cfg.exec_tf)
        hx = self.bridge.bars(sym, cfg.htf)
        self._init_runtime(rt, spec, status["account"] or {})
        tf_sec = TF_MINUTES[cfg.exec_tf] * 60
        server_now = int(spec.tick_time or status["account"].get("server_time") or 0)
        last_close = int(ex["time"].iloc[-1]) + tf_sec
        age_bars = (server_now - last_close) / tf_sec
        stale = server_now and age_bars > cfg.risk.max_data_age_bars

        an = Analyzer(ex, hx, cfg.strategy, cfg.exec_tf, cfg.htf)
        n = len(an)
        an.run_to(n - 1)
        times = an.df["time"].to_numpy()
        new_idx = [i for i in range(n) if rt.last_bar_time is None or times[i] > rt.last_bar_time]
        if rt.last_bar_time is None:
            new_idx = new_idx[-1:]
        b, rm = rt.broker, rt.rm
        spreads = an.df["spread"].to_numpy(dtype=float)
        for i in new_idx:
            rm.new_day_if_needed(an.df["dt"].iloc[i].strftime("%Y-%m-%d"), b.balance)
            ti = int(times[i])
            for pos in list(b.open):
                if pos.id in rt.pending_exit:
                    price = an.o[i] if pos.side == 1 else an.o[i] + spreads[i] * spec.point
                    b.close_position(pos, price, i, ti, rt.pending_exit.pop(pos.id))
                    rm.register_close(pos.pnl)
                    self.journal.log_trade(pos.to_dict())
            if rt.pending and rt.pending["decision"]["bar_time"] < ti:
                dd = rt.pending["decision"]
                pos = b.open_position(dd["side"], rt.pending["volume"], dd["sl"], dd["tp"], i, ti, an.o[i],
                                      spreads[i], dd["score"], dd["reason"])
                self.journal.log_trade(pos.to_dict())
                rt.pending = None
            for pos in b.on_bar(i, ti, an.o[i], an.h[i], an.l[i], an.c[i], spreads[i]):
                rm.register_close(pos.pnl)
                self.journal.log_trade(pos.to_dict())
            for pos in list(b.open):
                if (ti - pos.open_time) / tf_sec >= cfg.strategy.max_hold_bars:
                    rt.pending_exit[pos.id] = f"Durée max ({cfg.strategy.max_hold_bars} bougies)"
                for ev in an.tracker.events:
                    if ev.idx == i and ev.side == -pos.side:
                        rt.pending_exit[pos.id] = f"{ev.kind} opposé : scénario invalidé"

        t = n - 1
        dec = an.evaluate(t)
        for k in ("entry", "sl", "tp"):  # niveaux au pas de prix du symbole
            if getattr(dec, k) is not None:
                setattr(dec, k, round(getattr(dec, k), spec.digits))
        signal = dec.action
        row = an.df.iloc[t]
        news = self._news_block(int(times[t]) + tf_sec)
        blocks = []
        if stale:
            blocks.append(f"Données figées ({age_bars:.0f} bougies de retard : marché fermé ?)")
        if dec.action in (BUY, SELL):
            blocks += rm.pre_trade_blocks(
                equity=b.balance, open_risk_money=b.open_risk_money(),
                open_on_symbol=len(b.open) + (1 if rt.pending else 0),
                spread_price=(spec.spread_points or spreads[t]) * spec.point,
                atr=float(row["atr"]), atr_pct=None if row["atr_pct"] != row["atr_pct"] else float(row["atr_pct"]),
                news_blocked=news)
            size = size_position(b.balance, rm.effective_risk_pct(), spec, dec.entry, dec.sl)
            if size["blocked"]:
                blocks.append(size["blocked"])
            else:
                dec.volume, dec.risk_money = size["volume"], size["risk_money"]
        dec.blocked_by = blocks
        if dec.action in (BUY, SELL) and blocks:
            dec.action = WAIT
            dec.reason = f"Signal {signal} bloqué par la gestion du risque"
        if rt.pending_exit:
            dec.action, dec.reason = EXIT, "; ".join(rt.pending_exit.values())
        d = dec.to_dict()
        d["signal"] = signal
        if t in new_idx:  # une seule décision journalisée par bougie clôturée
            self.journal.log_decision(sym, cfg.exec_tf, d)
            if dec.action in (BUY, SELL):
                rt.pending = {"decision": d, "volume": dec.volume}
        rt.last_bar_time = int(times[-1])

        calib = calibration_lookup(self.report, dec.side, dec.score, sym, cfg.exec_tf) if dec.side else None
        view = an.market_view(t, calib)
        chart_n = min(160, n)
        cd = an.df.iloc[n - chart_n:]
        state = {
            "ok": True, "symbol": sym, "exec_tf": cfg.exec_tf, "htf": cfg.htf,
            "stale": bool(stale), "data_age_bars": round(age_bars, 1) if server_now else None,
            "spec": asdict(spec), "decision": d, "view": view,
            "chart": {"t": cd["time"].tolist(), "o": cd["open"].round(5).tolist(), "h": cd["high"].round(5).tolist(),
                      "l": cd["low"].round(5).tolist(), "c": cd["close"].round(5).tolist(),
                      "ema": [None if x != x else round(x, 5) for x in cd["ema_slow"]],
                      "vwap": [None if x != x else round(x, 5) for x in cd["vwap"]], "offset": n - chart_n},
            "paper": {
                "balance": b.balance,
                "unrealized": b.unrealized(spec.bid or float(an.c[t]), spec.ask or float(an.c[t])),
                "open": [p.to_dict() for p in b.open], "pending": rt.pending,
                "risk_pct_effective": rm.effective_risk_pct(), "day_pnl": rm.day_pnl, "day_losses": rm.day_losses,
                "consecutive_losses": rm.consecutive_losses,
            },
        }
        self.bridge.write_analysis(sym, _ea_text(sym, cfg.exec_tf, d, view))
        return state

    # ------------------------------------------------------------ boucle
    def run_forever(self) -> None:
        while not self.stop_event.is_set():
            self.cycle()
            self.stop_event.wait(self.cfg.refresh_seconds)

    def snapshot(self) -> dict:
        with self.lock:
            return json.loads(json.dumps(self.state, default=float))


def _server_ts(text: str) -> int:
    """'AAAA-MM-JJ HH:MM' en heure serveur -> même échelle que les bougies MT5."""
    return int(datetime.strptime(text.strip(), "%Y-%m-%d %H:%M").replace(tzinfo=timezone.utc).timestamp())


def _ea_text(sym: str, tf: str, d: dict, v: dict) -> str:
    lines = [f"MT5 ANALYST (SIMULATION, aucun ordre reel) - {sym} {tf}",
             f"DECISION : {d['action']}" + (f"   (signal brut : {d['signal']})" if d["signal"] != d["action"] else "")]
    if d.get("entry") is not None and d["action"] in (BUY, SELL):
        lines += [f"Entree ~ {d['entry']:.2f}   SL {d['sl']:.2f}   TP {d['tp']:.2f}   R/R {d['rr']:.2f}",
                  f"Volume simule {d.get('volume')}"]
    lines.append(f"Raison : {d['reason']}")
    for b in d.get("blocked_by", []):
        lines.append(f"Bloque : {b}")
    lines.append(f"Tendance {tf} {v['trend_exec']} | biais HTF {v['bias_htf']}")
    return "\n".join(lines)
