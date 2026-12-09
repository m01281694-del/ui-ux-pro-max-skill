"""Données SYNTHÉTIQUES pour les tests uniquement (jamais utilisées par le moteur)."""
import json
import sys
import time
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))


def make_bars(n=6000, seed=7, start=1_700_000_000, step=300, price=2000.0):
    rng = np.random.default_rng(seed)
    drift = np.repeat(rng.normal(0, 0.0004, n // 200 + 1), 200)[:n]  # régimes de tendance
    rets = drift + rng.normal(0, 0.0012, n)
    close = price * np.exp(np.cumsum(rets))
    open_ = np.concatenate([[price], close[:-1]])
    span = np.abs(rng.normal(0, 0.0008, n)) * close
    high = np.maximum(open_, close) + span * rng.random(n)
    low = np.minimum(open_, close) - span * rng.random(n)
    t = start - start % 3600 + np.arange(n) * step
    return pd.DataFrame({"time": t, "open": open_.round(2), "high": high.round(2), "low": low.round(2),
                         "close": close.round(2), "tick_volume": rng.integers(50, 500, n),
                         "spread": rng.integers(15, 35, n), "real_volume": 0})


def resample(df, minutes):
    g = (df["time"] // (minutes * 60)) * minutes * 60
    out = df.groupby(g).agg(open=("open", "first"), high=("high", "max"), low=("low", "min"),
                            close=("close", "last"), tick_volume=("tick_volume", "sum"),
                            spread=("spread", "mean"), real_volume=("real_volume", "sum")).reset_index()
    return out.rename(columns={"index": "time"}).rename(columns={out.columns[0]: "time"})


@pytest.fixture
def raw_m5():
    return make_bars()


@pytest.fixture
def m5(raw_m5):
    from analyst.data import validate_bars
    return validate_bars(raw_m5)


@pytest.fixture
def h1(raw_m5):
    from analyst.data import validate_bars
    return validate_bars(resample(raw_m5, 60))


XAU_SPEC = {"symbol": "XAUUSD", "point": 0.01, "digits": 2, "contract_size": 100.0, "tick_size": 0.01,
            "tick_value": 1.0, "volume_min": 0.01, "volume_step": 0.01, "volume_max": 100.0,
            "bid": 2000.0, "ask": 2000.25, "spread_points": 25, "currency_profit": "USD"}


@pytest.fixture
def bridge_dir(tmp_path, raw_m5):
    """Reproduit exactement les fichiers écrits par l'EA MT5Bridge."""
    d = tmp_path / "MT5Bridge"
    d.mkdir()
    win = raw_m5.iloc[-1000:]
    win.to_csv(d / "bars_XAUUSD_M5.csv", index=False)
    resample(raw_m5, 60).iloc[-500:].to_csv(d / "bars_XAUUSD_H1.csv", index=False)
    raw_m5.to_csv(d / "history_XAUUSD_M5.csv", index=False)
    resample(raw_m5, 60).to_csv(d / "history_XAUUSD_H1.csv", index=False)
    spec = dict(XAU_SPEC, tick_time=int(win["time"].iloc[-1]) + 330)
    (d / "symbol_XAUUSD.json").write_text(json.dumps(spec))
    (d / "account.json").write_text(json.dumps({"login": 123, "server": "Demo", "company": "Test", "currency": "USD",
                                                "balance": 10000, "equity": 10000, "trade_mode": 0, "leverage": 100,
                                                "server_time": spec["tick_time"]}))
    return d
