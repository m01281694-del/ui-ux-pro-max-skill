import numpy as np

from analyst.structure import StructureTracker


def _bars(closes):
    c = np.array(closes, dtype=float)
    o = np.concatenate([[c[0]], c[:-1]])
    h = np.maximum(o, c) + 0.1
    l = np.minimum(o, c) - 0.1
    return o, h, l, c


def test_fvg_bullish_detected_at_third_candle():
    o = np.array([10, 10.5, 11.0, 13.0])
    c = np.array([10.4, 11.0, 13.0, 13.2])
    h = np.array([10.5, 11.1, 13.1, 13.3])
    l = np.array([9.9, 10.4, 11.0, 12.9])
    trk = StructureTracker(o, h, l, c, np.full(4, 1.0), k=1, min_fvg_atr=0.0)
    trk.run_to(3)
    fvg = [z for z in trk.zones if z.kind == "FVG" and z.side == 1]
    # bougie 3 : low 12.9 > high de la bougie 1 (11.1)
    assert any(abs(z.bottom - 11.1) < 1e-9 and abs(z.top - 12.9) < 1e-9 and z.known == 3 for z in fvg)


def test_bos_and_choch_sequence():
    # baisse avec creux, rebond qui casse le dernier sommet -> CHoCH haussier
    closes = [20, 19, 18, 17, 18.5, 17.5, 16, 15, 16, 17, 18, 19, 20, 21, 22]
    o, h, l, c = _bars(closes)
    trk = StructureTracker(o, h, l, c, np.ones(len(c)), k=1)
    trk.run_to(len(c) - 1)
    kinds = [(e.kind, e.side) for e in trk.events]
    assert ("BOS", -1) in kinds
    assert ("CHOCH", 1) in kinds
    assert trk.trend == 1
    assert any(z.kind == "OB" and z.side == 1 for z in trk.zones)


def test_swing_needs_k_bars_to_confirm():
    closes = [1, 2, 3, 5, 3, 2, 1]
    o, h, l, c = _bars(closes)
    trk = StructureTracker(o, h, l, c, np.ones(len(c)), k=2)
    trk.run_to(4)
    assert trk.highs == []           # sommet en 3 pas encore confirmé
    trk.run_to(5)
    assert trk.highs[0].idx == 3 and trk.highs[0].known == 5


def test_sweep_detected():
    # sommet en 2, puis mèche au-dessus clôturée en dessous
    o = np.array([1, 2, 3, 2.5, 2.0, 2.2])
    c = np.array([2, 3, 2.5, 2.0, 2.2, 2.4])
    h = np.array([2.1, 3.1, 3.0, 2.6, 2.3, 3.5])
    l = np.array([0.9, 1.9, 2.4, 1.9, 1.9, 2.1])
    trk = StructureTracker(o, h, l, c, np.ones(6), k=1)
    trk.run_to(5)
    assert any(s.side == -1 and abs(s.level - 3.1) < 1e-9 and s.idx == 5 for s in trk.sweeps)
