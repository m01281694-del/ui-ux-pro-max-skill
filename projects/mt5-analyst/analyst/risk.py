"""Gestion du risque : taille de position, filtres et limites. Le risque n'est JAMAIS augmenté après une perte."""
from __future__ import annotations

import math
from dataclasses import dataclass, field

from .config import RiskParams
from .data import SymbolSpec


def loss_per_lot(spec: SymbolSpec, sl_distance: float) -> float:
    """Perte, en devise du compte, pour 1 lot si le stop est touché."""
    return abs(sl_distance) / spec.tick_size * spec.tick_value


def _round_step(x: float, step: float) -> float:
    decimals = max(0, -int(math.floor(math.log10(step)))) if step < 1 else 0
    return round(math.floor(x / step + 1e-9) * step, decimals)


def size_position(equity: float, risk_pct: float, spec: SymbolSpec, entry: float, sl: float) -> dict:
    risk_budget = equity * risk_pct / 100.0
    lpl = loss_per_lot(spec, entry - sl)
    if lpl <= 0 or equity <= 0:
        return {"volume": 0.0, "blocked": "Distance de stop ou capital invalide"}
    vol = min(_round_step(risk_budget / lpl, spec.volume_step), spec.volume_max)
    if vol < spec.volume_min:
        min_risk = spec.volume_min * lpl
        return {"volume": 0.0, "blocked": (
            f"Lot minimum {spec.volume_min} = risque {min_risk:.2f} ({100 * min_risk / equity:.1f} % du capital) "
            f"> limite {risk_pct:.2f} % ({risk_budget:.2f}) : ne pas entrer")}
    risk_money = vol * lpl
    return {"volume": vol, "risk_money": risk_money, "risk_pct": 100 * risk_money / equity, "blocked": None}


@dataclass
class RiskManager:
    params: RiskParams
    day: str | None = None
    day_pnl: float = 0.0
    day_losses: int = 0
    consecutive_losses: int = 0
    day_start_equity: float | None = None
    history: list = field(default_factory=list)

    def new_day_if_needed(self, day: str, equity: float) -> None:
        if day != self.day:
            self.day, self.day_pnl, self.day_losses, self.day_start_equity = day, 0.0, 0, equity

    def effective_risk_pct(self) -> float:
        """Divisé par 2 après une série de pertes ; jamais augmenté."""
        r = self.params.risk_pct
        if self.consecutive_losses >= self.params.reduce_after_losses:
            r = r / 2.0
        return min(r, self.params.risk_pct)

    def register_close(self, pnl: float) -> None:
        self.day_pnl += pnl
        if pnl < 0:
            self.day_losses += 1
            self.consecutive_losses += 1
        else:
            self.consecutive_losses = 0

    def pre_trade_blocks(self, *, equity: float, open_risk_money: float, open_on_symbol: int,
                         spread_price: float, atr: float, atr_pct: float | None,
                         news_blocked: str | None = None) -> list[str]:
        p, blocks = self.params, []
        if open_on_symbol >= p.max_positions_per_symbol:
            blocks.append("Position déjà ouverte sur ce symbole")
        if self.day_start_equity and self.day_pnl <= -self.day_start_equity * p.daily_loss_limit_pct / 100:
            blocks.append(f"Perte journalière maximale atteinte ({p.daily_loss_limit_pct} %)")
        if self.day_losses >= p.max_daily_losses:
            blocks.append(f"{self.day_losses} pertes aujourd'hui : arrêt jusqu'à demain")
        if equity > 0 and (open_risk_money / equity * 100) + self.effective_risk_pct() > p.max_total_risk_pct:
            blocks.append(f"Exposition totale > {p.max_total_risk_pct} %")
        if atr > 0 and spread_price > p.max_spread_atr * atr:
            blocks.append(f"Spread trop large ({spread_price:.2f} > {p.max_spread_atr} ATR)")
        if atr_pct is not None and atr_pct > p.atr_pct_high:
            blocks.append(f"Volatilité extrême (ATR au percentile {atr_pct:.0f})")
        if atr_pct is not None and atr_pct < p.atr_pct_low:
            blocks.append(f"Marché trop calme (ATR au percentile {atr_pct:.0f})")
        if news_blocked:
            blocks.append(news_blocked)
        return blocks
