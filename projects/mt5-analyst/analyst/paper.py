"""Courtier simulé (paper trading). Aucune connexion à un broker : tout se passe en mémoire.

Conventions (identiques en backtest et en direct) :
- décision prise à la clôture de la bougie t, exécution à l'OUVERTURE de t+1 ;
- les bougies MT5 sont en prix BID : un achat s'exécute au ask (bid + spread),
  une vente à découvert se clôture au ask ;
- si le stop et l'objectif sont touchés dans la même bougie, on retient le STOP (hypothèse prudente) ;
- en cas de gap au-delà du stop, la sortie se fait au prix d'ouverture (pire prix).
"""
from __future__ import annotations

from dataclasses import asdict, dataclass

from .data import SymbolSpec
from .risk import loss_per_lot


@dataclass
class Position:
    id: int
    symbol: str
    side: int
    volume: float
    entry: float
    sl: float
    tp: float
    open_index: int
    open_time: int
    risk_money: float
    score: int = 0
    reason: str = ""
    exit: float | None = None
    close_index: int | None = None
    close_time: int | None = None
    close_reason: str = ""
    pnl: float = 0.0
    r_multiple: float = 0.0

    def to_dict(self) -> dict:
        return asdict(self)


class PaperBroker:
    def __init__(self, spec: SymbolSpec, start_equity: float, commission_per_lot: float = 0.0):
        self.spec = spec
        self.balance = float(start_equity)
        self.commission = commission_per_lot
        self.open: list[Position] = []
        self.closed: list[Position] = []
        self._next_id = 1

    def _spread(self, spread_points: float) -> float:
        return float(spread_points) * self.spec.point

    def open_risk_money(self) -> float:
        return sum(p.risk_money for p in self.open)

    def open_position(self, side: int, volume: float, sl: float, tp: float, index: int, time: int,
                      bar_open: float, spread_points: float, score: int = 0, reason: str = "") -> Position:
        if sl is None or tp is None:
            raise ValueError("Refus : aucune position simulée sans Stop Loss et Take Profit")
        entry = bar_open + self._spread(spread_points) if side == 1 else bar_open
        risk = loss_per_lot(self.spec, entry - sl) * volume + self.commission * volume
        pos = Position(self._next_id, self.spec.symbol, side, volume, entry, sl, tp, index, time,
                       risk, score, reason)
        self._next_id += 1
        self.open.append(pos)
        return pos

    def _pnl(self, pos: Position, exit_price: float) -> float:
        gross = pos.side * (exit_price - pos.entry) / self.spec.tick_size * self.spec.tick_value * pos.volume
        return gross - self.commission * pos.volume

    def close_position(self, pos: Position, price: float, index: int, time: int, reason: str) -> Position:
        pos.exit, pos.close_index, pos.close_time, pos.close_reason = price, index, time, reason
        pos.pnl = self._pnl(pos, price)
        pos.r_multiple = pos.pnl / pos.risk_money if pos.risk_money > 0 else 0.0
        self.balance += pos.pnl
        self.open.remove(pos)
        self.closed.append(pos)
        return pos

    def on_bar(self, index: int, time: int, o: float, h: float, l: float, c: float,
               spread_points: float, max_hold: int | None = None) -> list[Position]:
        """Vérifie stop / objectif sur la bougie `index` (prix BID)."""
        done = []
        spr = self._spread(spread_points)
        for pos in list(self.open):
            if pos.side == 1:
                if o <= pos.sl:
                    done.append(self.close_position(pos, o, index, time, "Stop (gap)"))
                elif l <= pos.sl:
                    done.append(self.close_position(pos, pos.sl, index, time, "Stop Loss"))
                elif o >= pos.tp:
                    done.append(self.close_position(pos, o, index, time, "Objectif (gap)"))
                elif h >= pos.tp:
                    done.append(self.close_position(pos, pos.tp, index, time, "Take Profit"))
            else:
                ao, ah, al = o + spr, h + spr, l + spr
                if ao >= pos.sl:
                    done.append(self.close_position(pos, ao, index, time, "Stop (gap)"))
                elif ah >= pos.sl:
                    done.append(self.close_position(pos, pos.sl, index, time, "Stop Loss"))
                elif ao <= pos.tp:
                    done.append(self.close_position(pos, ao, index, time, "Objectif (gap)"))
                elif al <= pos.tp:
                    done.append(self.close_position(pos, pos.tp, index, time, "Take Profit"))
            if pos in self.open and max_hold is not None and index - pos.open_index >= max_hold:
                price = c if pos.side == 1 else c + spr
                done.append(self.close_position(pos, price, index, time, f"Durée max ({max_hold} bougies)"))
        return done

    def unrealized(self, bid: float, ask: float) -> float:
        return sum(self._pnl(p, bid if p.side == 1 else ask) for p in self.open)
