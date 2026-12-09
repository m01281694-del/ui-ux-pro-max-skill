"""Journal SQLite : chaque décision et chaque position simulée sont enregistrées."""
from __future__ import annotations

import json
import sqlite3
import threading
import time
from pathlib import Path


class Journal:
    def __init__(self, path: str | Path):
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        self.db = sqlite3.connect(str(path), check_same_thread=False)
        self.lock = threading.Lock()
        with self.lock:
            self.db.executescript("""
            CREATE TABLE IF NOT EXISTS decisions(
              id INTEGER PRIMARY KEY, logged_at REAL, symbol TEXT, tf TEXT, bar_time INTEGER,
              action TEXT, side INTEGER, entry REAL, sl REAL, tp REAL, rr REAL, score INTEGER,
              volume REAL, reason TEXT, blocked_by TEXT, checks TEXT);
            CREATE TABLE IF NOT EXISTS trades(
              id INTEGER PRIMARY KEY, symbol TEXT, side INTEGER, volume REAL, entry REAL, sl REAL, tp REAL,
              open_time INTEGER, exit REAL, close_time INTEGER, close_reason TEXT, pnl REAL, r_multiple REAL,
              risk_money REAL, score INTEGER, reason TEXT);
            CREATE UNIQUE INDEX IF NOT EXISTS ux_dec ON decisions(symbol, tf, bar_time);
            """)
            self.db.commit()

    def log_decision(self, symbol: str, tf: str, d: dict) -> None:
        with self.lock:
            self.db.execute(
                "INSERT OR REPLACE INTO decisions(logged_at,symbol,tf,bar_time,action,side,entry,sl,tp,rr,score,volume,reason,blocked_by,checks)"
                " VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                (time.time(), symbol, tf, d["bar_time"], d["action"], d["side"], d["entry"], d["sl"], d["tp"],
                 d["rr"], d["score"], d.get("volume"), d["reason"], json.dumps(d.get("blocked_by", []), ensure_ascii=False),
                 json.dumps(d.get("checks", []), ensure_ascii=False)))
            self.db.commit()

    def log_trade(self, p: dict) -> None:
        with self.lock:
            self.db.execute(
                "INSERT OR REPLACE INTO trades(id,symbol,side,volume,entry,sl,tp,open_time,exit,close_time,close_reason,pnl,r_multiple,risk_money,score,reason)"
                " VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                (p["id"], p["symbol"], p["side"], p["volume"], p["entry"], p["sl"], p["tp"], p["open_time"], p["exit"],
                 p["close_time"], p["close_reason"], p["pnl"], p["r_multiple"], p["risk_money"], p["score"], p["reason"]))
            self.db.commit()

    def recent_decisions(self, limit: int = 200) -> list[dict]:
        with self.lock:
            cur = self.db.execute("SELECT * FROM decisions ORDER BY bar_time DESC, id DESC LIMIT ?", (limit,))
            cols = [c[0] for c in cur.description]
            rows = [dict(zip(cols, r)) for r in cur.fetchall()]
        for r in rows:
            r["blocked_by"] = json.loads(r["blocked_by"] or "[]")
            r["checks"] = json.loads(r["checks"] or "[]")
        return rows

    def closed_trades(self, limit: int = 500) -> list[dict]:
        with self.lock:
            cur = self.db.execute("SELECT * FROM trades WHERE close_time IS NOT NULL ORDER BY close_time DESC LIMIT ?", (limit,))
            cols = [c[0] for c in cur.description]
            return [dict(zip(cols, r)) for r in cur.fetchall()]
