"""Configuration : paramètres de stratégie, de risque et chemins."""
from __future__ import annotations

import glob
import json
import os
from dataclasses import asdict, dataclass, field
from pathlib import Path

TF_MINUTES = {"M1": 1, "M5": 5, "M15": 15, "M30": 30, "H1": 60, "H4": 240, "D1": 1440}

PROJECT_DIR = Path(__file__).resolve().parent.parent


@dataclass
class StrategyParams:
    """Règles de la stratégie A (continuation SMC confirmée). Voir docs/STRATEGIE.md."""
    swing_lookback: int = 3          # bougies de chaque côté pour confirmer un swing (fractal)
    structure_recent_bars: int = 24  # le BOS/CHoCH doit être récent (en bougies d'exécution)
    min_confluence: int = 2          # confirmations secondaires minimum (sur 6)
    min_rr: float = 1.5              # rapport risque/rendement minimum
    sl_buffer_atr: float = 0.2       # marge sous/sur la zone pour le stop, en ATR
    min_sl_atr: float = 0.5          # stop trop serré = bruit -> refus
    max_sl_atr: float = 3.0          # stop trop large -> refus
    default_rr_if_no_target: float = 2.0
    rsi_long_max: float = 70.0
    rsi_long_min: float = 40.0
    rsi_short_min: float = 30.0
    rsi_short_max: float = 60.0
    max_hold_bars: int = 96          # sortie forcée après N bougies
    htf_ema: int = 50
    min_fvg_atr: float = 0.1         # taille minimale d'un FVG, en ATR
    warmup_bars: int = 200           # pas de décision avant d'avoir assez d'historique


@dataclass
class RiskParams:
    risk_pct: float = 1.0                 # risque par position, % de l'equity
    max_total_risk_pct: float = 2.0       # risque cumulé maximum des positions ouvertes
    max_positions_per_symbol: int = 1
    daily_loss_limit_pct: float = 3.0     # blocage de la journée au-delà
    max_daily_losses: int = 2             # blocage après N pertes dans la journée
    reduce_after_losses: int = 3          # après N pertes consécutives : risque divisé par 2 (jamais augmenté)
    max_spread_atr: float = 0.25          # spread maximum en fraction d'ATR
    atr_pct_low: float = 5.0              # volatilité trop faible (percentile ATR)
    atr_pct_high: float = 97.0            # volatilité extrême (news) -> blocage
    commission_per_lot: float = 0.0       # commission aller-retour par lot, devise du compte
    max_data_age_bars: float = 3.0        # données plus vieilles que N bougies -> blocage


@dataclass
class Config:
    bridge_dir: str | None = None
    symbols: list = field(default_factory=lambda: ["XAUUSD"])
    exec_tf: str = "M5"
    htf: str = "H1"
    data_dir: str = str(PROJECT_DIR / "data")
    dashboard_host: str = "127.0.0.1"
    dashboard_port: int = 8765
    refresh_seconds: float = 5.0
    paper_start_equity: float | None = None   # None = equity du compte MT5 démo
    strategy: StrategyParams = field(default_factory=StrategyParams)
    risk: RiskParams = field(default_factory=RiskParams)

    def to_dict(self) -> dict:
        return asdict(self)


def _merge(dc, values: dict):
    for k, v in values.items():
        if hasattr(dc, k):
            setattr(dc, k, v)
    return dc


def load_config(path: str | os.PathLike | None = None) -> Config:
    cfg = Config()
    path = Path(path) if path else PROJECT_DIR / "config.json"
    if path.exists():
        raw = json.loads(path.read_text(encoding="utf-8"))
        strat = raw.pop("strategy", {})
        risk = raw.pop("risk", {})
        _merge(cfg, raw)
        _merge(cfg.strategy, strat)
        _merge(cfg.risk, risk)
    # Paramètres validés par le backtest (cli promote) : priorité sur les défauts
    active = Path(cfg.data_dir) / "params.active.json"
    if active.exists():
        _merge(cfg.strategy, json.loads(active.read_text(encoding="utf-8")))
    if os.environ.get("MT5_BRIDGE_DIR"):
        cfg.bridge_dir = os.environ["MT5_BRIDGE_DIR"]
    if not cfg.bridge_dir:
        cfg.bridge_dir = detect_bridge_dir()
    if cfg.exec_tf not in TF_MINUTES or cfg.htf not in TF_MINUTES:
        raise ValueError(f"Unités de temps inconnues : {cfg.exec_tf}/{cfg.htf}")
    if TF_MINUTES[cfg.htf] <= TF_MINUTES[cfg.exec_tf]:
        raise ValueError("htf doit être supérieure à exec_tf")
    return cfg


def detect_bridge_dir() -> str | None:
    """Cherche le dossier Common/Files/MT5Bridge de MetaTrader 5 (Mac/Wine ou Windows)."""
    home = Path.home()
    patterns = [
        # MT5 officiel pour macOS (bouteille Wine fournie par MetaQuotes)
        str(home / "Library/Application Support/net.metaquotes.wine.metatrader5/drive_c/users/*/AppData/Roaming/MetaQuotes/Terminal/Common/Files/MT5Bridge"),
        # Anciennes versions / CrossOver
        str(home / "Library/Application Support/MetaTrader 5/Bottles/*/drive_c/users/*/AppData/Roaming/MetaQuotes/Terminal/Common/Files/MT5Bridge"),
        str(home / ".wine/drive_c/users/*/AppData/Roaming/MetaQuotes/Terminal/Common/Files/MT5Bridge"),
    ]
    if os.environ.get("APPDATA"):
        patterns.append(os.path.join(os.environ["APPDATA"], "MetaQuotes", "Terminal", "Common", "Files", "MT5Bridge"))
    for pat in patterns:
        hits = sorted(glob.glob(pat))
        if hits:
            return hits[0]
    return None
