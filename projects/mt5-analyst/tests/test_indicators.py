import numpy as np
import pandas as pd

from analyst import indicators as ind


def test_rsi_wilder_matches_manual():
    close = pd.Series([44.34, 44.09, 44.15, 43.61, 44.33, 44.83, 45.10, 45.42, 45.84, 46.08,
                       45.89, 46.03, 45.61, 46.28, 46.28, 46.00, 46.03, 46.41, 46.22, 45.64])
    r = ind.rsi(close, 14)
    d = close.diff().to_numpy()[1:]
    g, l = np.clip(d, 0, None), np.clip(-d, 0, None)
    # Lissage de Wilder pur à partir de la première valeur (convention ewm adjust=False)
    ag, al = g[0], l[0]
    for i in range(1, len(d)):
        ag = ag + (g[i] - ag) / 14
        al = al + (l[i] - al) / 14
    assert abs(r.iloc[-1] - (100 - 100 / (1 + ag / al))) < 1e-9
    assert r.iloc[:13].isna().all()


def test_rsi_bounds_and_all_gains():
    up = pd.Series(np.arange(1, 40, dtype=float))
    assert ind.rsi(up).dropna().eq(100).all()


def test_atr_positive_and_causal(m5):
    a = ind.atr(m5["high"], m5["low"], m5["close"])
    assert (a.dropna() > 0).all()
    a2 = ind.atr(m5["high"].iloc[:3000], m5["low"].iloc[:3000], m5["close"].iloc[:3000])
    np.testing.assert_allclose(a.iloc[:3000].to_numpy(), a2.to_numpy(), equal_nan=True)


def test_vwap_resets_each_day(m5):
    v = ind.session_vwap(m5)
    first_of_day = m5.groupby(m5["dt"].dt.normalize()).head(1).index
    tp = (m5["high"] + m5["low"] + m5["close"]) / 3
    np.testing.assert_allclose(v.loc[first_of_day], tp.loc[first_of_day])


def test_macd_hist_definition(m5):
    m = ind.macd(m5["close"])
    np.testing.assert_allclose((m["macd"] - m["macd_signal"]).dropna(), m["macd_hist"].dropna())


def test_add_all_columns(m5):
    out = ind.add_all(m5)
    for c in ["ema_fast", "ema_slow", "rsi", "macd_hist", "atr", "atr_pct", "vwap", "vol_ratio", "bb_up"]:
        assert c in out
