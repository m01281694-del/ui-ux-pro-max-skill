import json
import os
import threading
import time
import urllib.request

import pandas as pd

from analyst.config import Config
from analyst.data import Bridge
from analyst.engine import Engine
from analyst.server import make_server


def _cfg(bridge_dir, tmp_path):
    return Config(bridge_dir=str(bridge_dir), data_dir=str(tmp_path / "data"), refresh_seconds=1)


def test_bridge_status_and_stale(bridge_dir):
    b = Bridge(bridge_dir, stale_seconds=30)
    st = b.status()
    assert st["connected"] and st["account"]["trade_mode_name"] == "DEMO"
    old = time.time() - 120
    os.utime(bridge_dir / "account.json", (old, old))
    st = b.status()
    assert not st["connected"] and "Aucune mise à jour" in st["reason"]


def test_missing_bridge_blocks(tmp_path):
    eng = Engine(Config(bridge_dir=str(tmp_path / "absent"), data_dir=str(tmp_path / "d")))
    eng.cycle()
    s = eng.snapshot()["symbols"]["XAUUSD"]
    assert s["ok"] is False and s["decision"]["action"] == "ATTENTE"


def test_engine_cycle_writes_state_journal_and_ea_text(bridge_dir, tmp_path):
    eng = Engine(_cfg(bridge_dir, tmp_path))
    eng.cycle()
    s = eng.snapshot()["symbols"]["XAUUSD"]
    assert s["ok"], s.get("error")
    assert s["decision"]["action"] in ("ACHAT", "VENTE", "ATTENTE", "SORTIE")
    assert len(s["chart"]["c"]) == 160 and s["view"]["scenarios"]
    assert (bridge_dir / "analysis_XAUUSD.txt").read_text(encoding="ascii").startswith("MT5 ANALYST")
    assert eng.journal.recent_decisions()  # décision journalisée
    assert (tmp_path / "data" / "paper_state.json").exists()


def test_engine_processes_new_bars_and_restores_state(bridge_dir, tmp_path, raw_m5):
    cfg = _cfg(bridge_dir, tmp_path)
    # Démarre 300 bougies plus tôt puis fait avancer le "marché" bougie par bougie
    full = raw_m5.iloc[-1300:].reset_index(drop=True)
    from conftest import resample
    h1_all = resample(raw_m5, 60)
    eng = None
    actions = []
    for k in range(1000, 1300, 5):
        win = full.iloc[k - 1000:k]
        win.to_csv(bridge_dir / "bars_XAUUSD_M5.csv", index=False)
        last_close = int(win["time"].iloc[-1]) + 300
        h1_all[h1_all["time"] + 3600 <= last_close].iloc[-500:].to_csv(bridge_dir / "bars_XAUUSD_H1.csv", index=False)
        spec = json.loads((bridge_dir / "symbol_XAUUSD.json").read_text())
        spec["tick_time"] = last_close + 10
        (bridge_dir / "symbol_XAUUSD.json").write_text(json.dumps(spec))
        os.utime(bridge_dir / "account.json")
        if eng is None or k == 1150:   # redémarrage au milieu : l'état doit être restauré
            eng = Engine(cfg)
        eng.cycle()
        s = eng.snapshot()["symbols"]["XAUUSD"]
        assert s["ok"], s.get("error")
        assert not s["stale"]
        actions.append(s["decision"]["action"])
    rows = eng.journal.recent_decisions(1000)
    assert len(rows) == 60       # une décision par cycle (5 nouvelles bougies, décision sur la dernière)
    assert eng.rt["XAUUSD"].broker.balance > 0


def test_stale_data_blocks_trading(bridge_dir, tmp_path):
    spec = json.loads((bridge_dir / "symbol_XAUUSD.json").read_text())
    spec["tick_time"] += 3 * 86400   # marché "fermé" depuis 3 jours
    (bridge_dir / "symbol_XAUUSD.json").write_text(json.dumps(spec))
    eng = Engine(_cfg(bridge_dir, tmp_path))
    eng.cycle()
    s = eng.snapshot()["symbols"]["XAUUSD"]
    assert s["stale"] is True
    assert s["decision"]["action"] in ("ATTENTE", "SORTIE")


def test_dashboard_api(bridge_dir, tmp_path):
    cfg = _cfg(bridge_dir, tmp_path)
    eng = Engine(cfg)
    eng.cycle()
    srv = make_server(eng, "127.0.0.1", 0)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        get = lambda p: urllib.request.urlopen(f"http://127.0.0.1:{port}{p}", timeout=5)
        state = json.loads(get("/api/state").read())
        assert state["symbols"]["XAUUSD"]["ok"]
        assert isinstance(json.loads(get("/api/journal").read()), list)
        assert b"<html" in get("/").read().lower()
    finally:
        srv.shutdown()
