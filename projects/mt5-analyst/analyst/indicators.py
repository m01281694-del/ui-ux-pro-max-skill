"""Indicateurs techniques. Tous sont causaux : la valeur à l'index t n'utilise que les bougies <= t."""
from __future__ import annotations

import numpy as np
import pandas as pd


def ema(s: pd.Series, n: int) -> pd.Series:
    return s.ewm(span=n, adjust=False, min_periods=n).mean()


def sma(s: pd.Series, n: int) -> pd.Series:
    return s.rolling(n, min_periods=n).mean()


def rsi(close: pd.Series, n: int = 14) -> pd.Series:
    """RSI de Wilder."""
    delta = close.diff()
    gain = delta.clip(lower=0.0)
    loss = -delta.clip(upper=0.0)
    avg_gain = gain.ewm(alpha=1.0 / n, adjust=False, min_periods=n).mean()
    avg_loss = loss.ewm(alpha=1.0 / n, adjust=False, min_periods=n).mean()
    rs = avg_gain / avg_loss.replace(0.0, np.nan)
    out = 100.0 - 100.0 / (1.0 + rs)
    out = out.where(avg_loss != 0.0, 100.0)  # aucune perte -> RSI 100
    return out.where(avg_gain.notna())


def macd(close: pd.Series, fast: int = 12, slow: int = 26, signal: int = 9) -> pd.DataFrame:
    line = ema(close, fast) - ema(close, slow)
    sig = line.ewm(span=signal, adjust=False, min_periods=signal).mean()
    return pd.DataFrame({"macd": line, "macd_signal": sig, "macd_hist": line - sig})


def true_range(high: pd.Series, low: pd.Series, close: pd.Series) -> pd.Series:
    prev = close.shift(1)
    return pd.concat([high - low, (high - prev).abs(), (low - prev).abs()], axis=1).max(axis=1)


def atr(high: pd.Series, low: pd.Series, close: pd.Series, n: int = 14) -> pd.Series:
    return true_range(high, low, close).ewm(alpha=1.0 / n, adjust=False, min_periods=n).mean()


def bollinger(close: pd.Series, n: int = 20, k: float = 2.0) -> pd.DataFrame:
    mid = sma(close, n)
    sd = close.rolling(n, min_periods=n).std(ddof=0)
    return pd.DataFrame({"bb_mid": mid, "bb_up": mid + k * sd, "bb_low": mid - k * sd})


def session_vwap(df: pd.DataFrame) -> pd.Series:
    """VWAP réinitialisé chaque jour (heure serveur), pondéré par le tick volume MT5."""
    tp = (df["high"] + df["low"] + df["close"]) / 3.0
    vol = df["tick_volume"].astype(float).clip(lower=0.0)
    day = df["dt"].dt.normalize()
    pv = (tp * vol).groupby(day).cumsum()
    vv = vol.groupby(day).cumsum()
    return pv / vv.replace(0.0, np.nan)


def rolling_percentile_rank(s: pd.Series, window: int = 500) -> pd.Series:
    """Rang percentile (0-100) de la valeur courante dans sa fenêtre passée."""
    def _rank(a: np.ndarray) -> float:
        last = a[-1]
        return 100.0 * (np.sum(a <= last) - 1) / max(len(a) - 1, 1)
    return s.rolling(window, min_periods=min(100, window)).apply(_rank, raw=True)


def add_all(df: pd.DataFrame, ema_fast: int = 20, ema_slow: int = 50) -> pd.DataFrame:
    """Ajoute toutes les colonnes d'indicateurs utilisées par la stratégie."""
    out = df.copy()
    out["ema_fast"] = ema(out["close"], ema_fast)
    out["ema_slow"] = ema(out["close"], ema_slow)
    out["rsi"] = rsi(out["close"])
    out = pd.concat([out, macd(out["close"]), bollinger(out["close"])], axis=1)
    out["atr"] = atr(out["high"], out["low"], out["close"])
    out["atr_pct"] = rolling_percentile_rank(out["atr"])
    out["vwap"] = session_vwap(out)
    vol = out["tick_volume"].astype(float)
    out["vol_ratio"] = vol / sma(vol, 20)
    return out
