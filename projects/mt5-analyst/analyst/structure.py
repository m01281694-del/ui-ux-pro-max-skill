"""Structure de marché et concepts Smart Money, calculés bougie par bougie SANS regarder le futur.

Chaque objet porte l'index de la bougie à laquelle il devient connu (`known`).
Un swing au point p n'est confirmé qu'à p + k (k bougies à droite) : c'est le
décalage inévitable d'un fractal, et le moteur le respecte strictement.
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np


@dataclass
class Swing:
    idx: int
    price: float
    kind: str        # 'H' (sommet) ou 'L' (creux)
    known: int       # index de confirmation
    broken: bool = False
    swept: bool = False


@dataclass
class StructEvent:
    idx: int
    kind: str        # 'BOS' ou 'CHOCH'
    side: int        # +1 haussier, -1 baissier
    level: float
    swing_idx: int


@dataclass
class Zone:
    kind: str        # 'OB' (order block) ou 'FVG'
    side: int        # +1 demande (haussière), -1 offre (baissière)
    top: float
    bottom: float
    origin: int      # bougie d'origine
    known: int       # bougie à laquelle la zone est connue
    touched: int | None = None
    invalidated: int | None = None

    @property
    def active(self) -> bool:
        return self.invalidated is None


@dataclass
class Sweep:
    idx: int
    side: int        # +1 : liquidité vendeuse prise sous un creux (signal haussier) ; -1 inverse
    level: float
    swing_idx: int


class StructureTracker:
    def __init__(self, open_, high, low, close, atr, k: int = 3, min_fvg_atr: float = 0.1,
                 zone_ttl: int = 400):
        self.o = np.asarray(open_, dtype=float)
        self.h = np.asarray(high, dtype=float)
        self.l = np.asarray(low, dtype=float)
        self.c = np.asarray(close, dtype=float)
        self.atr = np.asarray(atr, dtype=float)
        self.k = k
        self.min_fvg_atr = min_fvg_atr
        self.zone_ttl = zone_ttl
        self.t = -1
        self.highs: list[Swing] = []
        self.lows: list[Swing] = []
        self.events: list[StructEvent] = []
        self.zones: list[Zone] = []
        self.sweeps: list[Sweep] = []
        self.trend = 0
        self.ref_high: Swing | None = None   # dernier sommet confirmé non cassé
        self.ref_low: Swing | None = None

    # ------------------------------------------------------------------ étapes
    def run_to(self, t: int) -> "StructureTracker":
        while self.t < t:
            self.step(self.t + 1)
        return self

    def step(self, t: int) -> None:
        if t != self.t + 1:
            raise ValueError("step() doit avancer d'une bougie à la fois")
        self.t = t
        self._confirm_swings(t)
        self._update_zones(t)
        self._detect_sweeps(t)
        self._detect_breaks(t)
        self._detect_fvg(t)

    def _confirm_swings(self, t: int) -> None:
        k, p = self.k, t - self.k
        if p - k < 0:
            return
        h, l = self.h, self.l
        if h[p] > h[p - k:p].max() and h[p] >= h[p + 1:p + k + 1].max():
            s = Swing(p, float(h[p]), "H", t)
            self.highs.append(s)
            self.ref_high = s
        if l[p] < l[p - k:p].min() and l[p] <= l[p + 1:p + k + 1].min():
            s = Swing(p, float(l[p]), "L", t)
            self.lows.append(s)
            self.ref_low = s

    def _detect_sweeps(self, t: int) -> None:
        sh, sl = self.ref_high, self.ref_low
        if sh and not sh.broken and not sh.swept and sh.known < t and self.h[t] > sh.price and self.c[t] < sh.price:
            sh.swept = True
            self.sweeps.append(Sweep(t, -1, sh.price, sh.idx))
        if sl and not sl.broken and not sl.swept and sl.known < t and self.l[t] < sl.price and self.c[t] > sl.price:
            sl.swept = True
            self.sweeps.append(Sweep(t, +1, sl.price, sl.idx))

    def _detect_breaks(self, t: int) -> None:
        sh, sl = self.ref_high, self.ref_low
        if sh and not sh.broken and sh.known < t and self.c[t] > sh.price:
            sh.broken = True
            kind = "CHOCH" if self.trend == -1 else "BOS"
            self.trend = 1
            self.events.append(StructEvent(t, kind, +1, sh.price, sh.idx))
            self._make_order_block(t, sh.idx, +1)
        if sl and not sl.broken and sl.known < t and self.c[t] < sl.price:
            sl.broken = True
            kind = "CHOCH" if self.trend == 1 else "BOS"
            self.trend = -1
            self.events.append(StructEvent(t, kind, -1, sl.price, sl.idx))
            self._make_order_block(t, sl.idx, -1)

    def _make_order_block(self, t: int, swing_idx: int, side: int) -> None:
        """OB = dernière bougie opposée avant l'impulsion qui a cassé la structure."""
        lo, hi = swing_idx, t
        if side == 1:
            start = lo + int(np.argmin(self.l[lo:hi + 1]))
            opposite = lambda j: self.c[j] < self.o[j]
        else:
            start = lo + int(np.argmax(self.h[lo:hi + 1]))
            opposite = lambda j: self.c[j] > self.o[j]
        j = next((j for j in range(t - 1, start - 1, -1) if opposite(j)), start)
        self.zones.append(Zone("OB", side, float(self.h[j]), float(self.l[j]), j, t))

    def _detect_fvg(self, t: int) -> None:
        if t < 2:
            return
        a = self.atr[t]
        min_size = self.min_fvg_atr * a if np.isfinite(a) else 0.0
        if self.l[t] > self.h[t - 2] and self.l[t] - self.h[t - 2] >= min_size:
            self.zones.append(Zone("FVG", +1, float(self.l[t]), float(self.h[t - 2]), t - 1, t))
        if self.h[t] < self.l[t - 2] and self.l[t - 2] - self.h[t] >= min_size:
            self.zones.append(Zone("FVG", -1, float(self.l[t - 2]), float(self.h[t]), t - 1, t))

    def _update_zones(self, t: int) -> None:
        keep = []
        for z in self.zones:
            if z.invalidated is None and z.known < t:
                if z.side == 1:
                    if z.touched is None and self.l[t] <= z.top:
                        z.touched = t
                    if self.c[t] < z.bottom:
                        z.invalidated = t
                else:
                    if z.touched is None and self.h[t] >= z.bottom:
                        z.touched = t
                    if self.c[t] > z.top:
                        z.invalidated = t
            if t - z.known <= self.zone_ttl:
                keep.append(z)
        self.zones = keep

    # ------------------------------------------------------------------ lecture
    def last_event(self) -> StructEvent | None:
        return self.events[-1] if self.events else None

    def active_zones(self, side: int | None = None) -> list[Zone]:
        return [z for z in self.zones if z.active and (side is None or z.side == side)]

    def swings_above(self, price: float) -> list[Swing]:
        return sorted([s for s in self.highs if s.price > price and not s.broken], key=lambda s: s.price)

    def swings_below(self, price: float) -> list[Swing]:
        return sorted([s for s in self.lows if s.price < price and not s.broken], key=lambda s: -s.price)

    def support_resistance(self, price: float, atr: float, lookback: int = 300, max_levels: int = 3) -> dict:
        """Niveaux = regroupement des swings confirmés proches (tolérance 0,5 ATR)."""
        pts = sorted(s.price for s in self.highs + self.lows if self.t - s.idx <= lookback)
        tol = 0.5 * atr if np.isfinite(atr) and atr > 0 else 0.0
        clusters: list[list[float]] = []
        for p in pts:
            if clusters and p - clusters[-1][-1] <= tol:
                clusters[-1].append(p)
            else:
                clusters.append([p])
        levels = [{"price": float(np.mean(c)), "touches": len(c)} for c in clusters]
        res = sorted([lv for lv in levels if lv["price"] > price], key=lambda x: x["price"])[:max_levels]
        sup = sorted([lv for lv in levels if lv["price"] < price], key=lambda x: -x["price"])[:max_levels]
        return {"resistances": res, "supports": sup}
