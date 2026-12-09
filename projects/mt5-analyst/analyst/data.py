"""Lecture et validation des fichiers écrits par l'EA MT5Bridge (et des historiques CSV)."""
from __future__ import annotations

import json
import time
from dataclasses import dataclass
from pathlib import Path

import pandas as pd

from .config import TF_MINUTES

BAR_COLUMNS = ["time", "open", "high", "low", "close", "tick_volume", "spread", "real_volume"]


class DataError(Exception):
    """Données absentes ou invalides : le moteur doit se bloquer (ATTENTE)."""


@dataclass
class SymbolSpec:
    symbol: str
    point: float = 0.01
    digits: int = 2
    contract_size: float = 100.0
    tick_size: float = 0.01
    tick_value: float = 1.0          # valeur d'un tick pour 1 lot, devise du compte
    volume_min: float = 0.01
    volume_step: float = 0.01
    volume_max: float = 100.0
    bid: float | None = None
    ask: float | None = None
    spread_points: int | None = None
    tick_time: int | None = None     # heure serveur du dernier tick (unix)
    currency_profit: str = "USD"

    @classmethod
    def from_dict(cls, d: dict) -> "SymbolSpec":
        keys = cls.__dataclass_fields__.keys()
        return cls(**{k: d[k] for k in keys if k in d})


def validate_bars(df: pd.DataFrame, name: str = "") -> pd.DataFrame:
    missing = [c for c in BAR_COLUMNS[:6] if c not in df.columns]
    if missing:
        raise DataError(f"{name}: colonnes manquantes {missing}")
    if df.empty:
        raise DataError(f"{name}: aucune bougie")
    df = df.copy()
    for c in ("spread", "real_volume"):
        if c not in df.columns:
            df[c] = 0
    df = df.drop_duplicates("time").sort_values("time").reset_index(drop=True)
    if df[["open", "high", "low", "close"]].isna().any().any():
        raise DataError(f"{name}: prix manquants (NaN)")
    bad = (df["high"] < df[["open", "close"]].max(axis=1)) | (df["low"] > df[["open", "close"]].min(axis=1))
    if bad.any():
        raise DataError(f"{name}: {int(bad.sum())} bougie(s) incohérente(s) (high/low)")
    df["time"] = df["time"].astype("int64")
    df["dt"] = pd.to_datetime(df["time"], unit="s")
    return df


def read_bars_csv(path: str | Path) -> pd.DataFrame:
    path = Path(path)
    if not path.exists():
        raise DataError(f"Fichier introuvable : {path}")
    df = pd.read_csv(path)
    return validate_bars(df, path.name)


def gap_report(df: pd.DataFrame, tf: str) -> dict:
    """Trous dans l'historique (hors week-end : écarts > 2 jours ignorés)."""
    step = TF_MINUTES[tf] * 60
    d = df["time"].diff().dropna()
    gaps = d[(d > step) & (d < 2 * 86400)]
    return {"count": int(len(gaps)), "largest_minutes": float(gaps.max() / 60) if len(gaps) else 0.0}


class Bridge:
    """Accès au dossier Common/Files/MT5Bridge alimenté par l'EA MT5Bridge.mq5."""

    def __init__(self, directory: str | Path | None, stale_seconds: float = 30.0):
        self.dir = Path(directory) if directory else None
        self.stale_seconds = stale_seconds

    def _path(self, name: str) -> Path:
        if self.dir is None:
            raise DataError("Dossier MT5Bridge introuvable : lance l'EA dans MT5 ou définis MT5_BRIDGE_DIR")
        return self.dir / name

    def _json(self, name: str) -> dict:
        p = self._path(name)
        if not p.exists():
            raise DataError(f"{name} absent : l'EA MT5Bridge tourne-t-il ?")
        try:
            return json.loads(p.read_text(encoding="utf-8", errors="replace"))
        except json.JSONDecodeError as e:
            raise DataError(f"{name} illisible : {e}") from e

    def status(self) -> dict:
        """État de la connexion MT5 : vivante si l'EA a écrit account.json récemment."""
        try:
            acc = self._json("account.json")
        except DataError as e:
            return {"connected": False, "reason": str(e), "account": None}
        age = time.time() - self._path("account.json").stat().st_mtime
        mode = {0: "DEMO", 1: "CONTEST", 2: "REAL"}.get(int(acc.get("trade_mode", -1)), "INCONNU")
        acc["trade_mode_name"] = mode
        connected = age <= self.stale_seconds
        reason = "" if connected else f"Aucune mise à jour de l'EA depuis {age:.0f} s"
        return {"connected": connected, "reason": reason, "age_seconds": round(age, 1), "account": acc}

    def bars(self, symbol: str, tf: str) -> pd.DataFrame:
        return read_bars_csv(self._path(f"bars_{symbol}_{tf}.csv"))

    def history(self, symbol: str, tf: str) -> pd.DataFrame:
        return read_bars_csv(self._path(f"history_{symbol}_{tf}.csv"))

    def spec(self, symbol: str) -> SymbolSpec:
        return SymbolSpec.from_dict(self._json(f"symbol_{symbol}.json"))

    def write_analysis(self, symbol: str, text: str) -> None:
        """Texte affiché par l'EA sur le graphique (Comment). ASCII uniquement."""
        if self.dir is None or not self.dir.is_dir():
            return
        import unicodedata
        ascii_text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
        tmp = self._path(f"analysis_{symbol}.txt.tmp")
        tmp.write_text(ascii_text, encoding="ascii")
        tmp.replace(self._path(f"analysis_{symbol}.txt"))
