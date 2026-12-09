import numpy as np
import pytest

from analyst.backtest import analyse_run, calibration, metrics, simulate, split_bounds, wilson
from analyst.config import RiskParams, StrategyParams
from analyst.data import SymbolSpec
from analyst.paper import PaperBroker
from analyst.risk import RiskManager, size_position
from analyst.signals import BUY, SELL, WAIT, Analyzer, htf_bias

from conftest import XAU_SPEC


def _decisions(m5, h1, upto):
    an = Analyzer(m5.iloc[:upto].reset_index(drop=True), h1, StrategyParams())
    out = []
    for t in range(len(an)):
        an.step(t)
        d = an.evaluate(t)
        out.append((d.action, d.entry, d.sl, d.tp, d.score))
    return out


def test_no_lookahead_decisions_identical_on_truncated_data(m5, h1):
    """Une décision à t ne doit pas changer si on supprime les bougies après t."""
    full = _decisions(m5, h1, 3000)
    part = _decisions(m5, h1, 2200)
    assert full[:2200] == part
    assert any(a in (BUY, SELL) for a, *_ in full), "la stratégie doit produire au moins un signal"


def test_htf_bias_uses_only_closed_htf_bars(m5, h1):
    b_full = htf_bias(m5, h1, "M5", "H1", StrategyParams())
    # supprimer les bougies H1 qui ne sont pas encore clôturées au moment de chaque M5 ne change rien
    cut = int(m5["time"].iloc[1500]) + 300
    h1_cut = h1[h1["time"] + 3600 <= cut]
    b_cut = htf_bias(m5.iloc[:1501], h1_cut, "M5", "H1", StrategyParams())
    assert (b_full[:1501] == b_cut).all()


def test_every_trade_signal_has_stop_and_target(m5, h1):
    an = Analyzer(m5.iloc[:3000].reset_index(drop=True), h1, StrategyParams())
    for t in range(len(an)):
        an.step(t)
        d = an.evaluate(t)
        if d.action == BUY:
            assert d.sl < d.entry < d.tp and d.rr >= 1.5
        elif d.action == SELL:
            assert d.tp < d.entry < d.sl and d.rr >= 1.5
        else:
            assert d.entry is None and d.sl is None


def test_size_blocks_small_account_like_40_eur():
    spec = SymbolSpec(**XAU_SPEC)
    r = size_position(40.0, 1.0, spec, 2000.0, 1997.0)    # stop 3 $ -> 3 par 0.01 lot
    assert r["volume"] == 0 and "Lot minimum" in r["blocked"]
    r = size_position(10000.0, 1.0, spec, 2000.0, 1997.0)  # 100 / 300 par lot = 0.33
    assert r["volume"] == pytest.approx(0.33) and r["risk_money"] <= 100.0


def test_risk_never_increases_after_losses():
    rm = RiskManager(RiskParams(risk_pct=1.0, reduce_after_losses=3))
    for _ in range(5):
        rm.register_close(-10)
        assert rm.effective_risk_pct() <= 1.0
    assert rm.effective_risk_pct() == 0.5
    rm.register_close(+5)
    assert rm.effective_risk_pct() == 1.0


def test_daily_limits_block():
    rm = RiskManager(RiskParams(max_daily_losses=2))
    rm.new_day_if_needed("2026-01-01", 1000)
    rm.register_close(-1); rm.register_close(-1)
    blocks = rm.pre_trade_blocks(equity=1000, open_risk_money=0, open_on_symbol=0, spread_price=0.2, atr=2.0, atr_pct=50)
    assert any("pertes aujourd'hui" in b for b in blocks)
    rm.new_day_if_needed("2026-01-02", 998)
    assert rm.pre_trade_blocks(equity=1000, open_risk_money=0, open_on_symbol=0, spread_price=0.2, atr=2.0, atr_pct=50) == []


def test_spread_and_volatility_filters():
    rm = RiskManager(RiskParams())
    b = rm.pre_trade_blocks(equity=1000, open_risk_money=0, open_on_symbol=0, spread_price=1.0, atr=2.0, atr_pct=99)
    assert any("Spread" in x for x in b) and any("extrême" in x for x in b)


def test_paper_stop_wins_when_both_hit_same_bar():
    br = PaperBroker(SymbolSpec(**XAU_SPEC), 10000)
    br.open_position(1, 0.1, sl=1995, tp=2010, index=0, time=0, bar_open=2000, spread_points=0)
    closed = br.on_bar(1, 300, 2000, 2015, 1990, 2005, 0)
    assert closed[0].close_reason == "Stop Loss" and closed[0].pnl == pytest.approx(-50.0)


def test_paper_gap_through_stop_exits_at_open():
    br = PaperBroker(SymbolSpec(**XAU_SPEC), 10000)
    br.open_position(1, 0.1, sl=1995, tp=2010, index=0, time=0, bar_open=2000, spread_points=0)
    p = br.on_bar(1, 300, 1990, 1992, 1985, 1988, 0)[0]
    assert p.exit == 1990 and p.r_multiple < -1


def test_paper_short_uses_ask_and_requires_stop():
    br = PaperBroker(SymbolSpec(**XAU_SPEC), 10000)
    with pytest.raises(ValueError):
        br.open_position(-1, 0.1, sl=None, tp=1990, index=0, time=0, bar_open=2000, spread_points=30)
    br.open_position(-1, 0.1, sl=2005, tp=1990, index=0, time=0, bar_open=2000, spread_points=30)
    # bid high 2004.8 + spread 0.30 = ask 2005.1 -> stop touché
    assert br.on_bar(1, 300, 2000, 2004.8, 1999, 2001, 30)[0].close_reason == "Stop Loss"


def test_metrics_and_wilson():
    tr = [{"pnl": 20, "r_multiple": 2.0}, {"pnl": -10, "r_multiple": -1.0}, {"pnl": -10, "r_multiple": -1.0}]
    m = metrics(tr, 1000)
    assert m["trades"] == 3 and m["profit_factor"] == pytest.approx(1.0)
    assert m["expectancy_r"] == pytest.approx(0.0)
    assert m["max_drawdown_pct"] == pytest.approx(100 * 20 / 1020)
    lo, hi = wilson(5, 10)
    assert lo < 0.5 < hi


def test_backtest_end_to_end_and_splits(m5, h1):
    spec = SymbolSpec(**XAU_SPEC)
    run = simulate(m5, h1, spec, StrategyParams(), RiskParams(), 10000, "M5", "H1")
    assert run["trades"], "le backtest doit produire des trades sur 6000 bougies"
    for t in run["trades"]:
        assert t["open_index"] > t["decision_index"]      # exécution APRÈS la décision
        assert t["close_index"] >= t["open_index"]
    bal = 10000 + sum(t["pnl"] for t in run["trades"])
    assert bal == pytest.approx(run["final_balance"])
    a = analyse_run(run, m5, StrategyParams(), 10000)
    b = split_bounds(m5, 200)
    assert b["train"][1] < b["validation"][0] <= b["validation"][1] < b["test"][0]
    total = sum(s["metrics"].get("trades", 0) for s in a["splits"].values())
    assert total == len(run["trades"])
    assert all(row["n"] >= 1 for row in calibration(run["trades"]))


def test_no_edge_on_pure_random_walk():
    """Garde-fou anti-biais : sur une marche aléatoire, aucune espérance significative ne doit apparaître.
    Un résultat très positif ici trahirait une fuite d'information future."""
    import pandas as pd
    from analyst.data import validate_bars
    from conftest import resample
    trades = []
    for seed in range(3):
        rng = np.random.default_rng(100 + seed)
        n = 8000
        close = 2000 * np.exp(np.cumsum(rng.normal(0, 0.0012, n)))
        o = np.concatenate([[2000.0], close[:-1]])
        span = np.abs(rng.normal(0, 0.0008, n)) * close
        df = pd.DataFrame({"time": 1_699_999_200 + np.arange(n) * 300, "open": o, "close": close,
                           "high": np.maximum(o, close) + span * rng.random(n),
                           "low": np.minimum(o, close) - span * rng.random(n),
                           "tick_volume": rng.integers(50, 500, n), "spread": 20, "real_volume": 0})
        run = simulate(validate_bars(df), validate_bars(resample(df, 60)), SymbolSpec(**XAU_SPEC),
                       StrategyParams(), RiskParams(), 10000, "M5", "H1")
        trades += run["trades"]
    m = metrics(trades, 10000)
    assert m["trades"] >= 30
    assert abs(m["expectancy_r"]) < 0.35, m
