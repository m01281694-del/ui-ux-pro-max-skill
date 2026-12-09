"""Ligne de commande : python -m analyst <commande>

  check     diagnostic de la connexion MT5 (dossier, fichiers, compte, données)
  run       moteur temps réel + tableau de bord (http://127.0.0.1:8765)
  backtest  test historique (train / validation / test)
  optimize  recherche de paramètres sur TRAIN, contrôle sur VALIDATION
  promote   active les paramètres optimisés s'ils ont passé la validation
"""
from __future__ import annotations

import argparse
import json
import shutil
import sys
import threading
import webbrowser
from dataclasses import asdict
from pathlib import Path

from .backtest import analyse_run, optimize, save_report, simulate
from .config import load_config
from .data import Bridge, DataError, SymbolSpec, gap_report, read_bars_csv


def _load_hist(cfg, args):
    bridge = Bridge(cfg.bridge_dir)
    if args.csv:
        ex = read_bars_csv(args.csv)
        hx = read_bars_csv(args.htf_csv) if args.htf_csv else None
        if hx is None:
            sys.exit("--htf-csv est requis avec --csv")
    else:
        ex, hx = bridge.history(args.symbol, cfg.exec_tf), bridge.history(args.symbol, cfg.htf)
    if args.spec:
        spec = SymbolSpec.from_dict(json.loads(Path(args.spec).read_text()))
    else:
        try:
            spec = bridge.spec(args.symbol)
        except DataError:
            print("ATTENTION : spécifications du symbole introuvables, valeurs XAUUSD par défaut "
                  "(contrat 100, tick 0.01 = 1.0). Résultats monétaires approximatifs.")
            spec = SymbolSpec(args.symbol)
    return ex, hx, spec


def cmd_check(cfg, args):
    print(f"Dossier MT5Bridge : {cfg.bridge_dir or 'INTROUVABLE'}")
    b = Bridge(cfg.bridge_dir)
    st = b.status()
    print(f"EA connecté      : {'oui' if st['connected'] else 'NON'} {st.get('reason', '')}")
    if st["account"]:
        a = st["account"]
        print(f"Compte           : {a.get('login')} {a.get('company')} [{a.get('trade_mode_name')}] "
              f"{a.get('equity')} {a.get('currency')}")
        if a.get("trade_mode_name") == "REAL":
            print("  -> Compte RÉEL détecté. Le système reste en simulation : aucun ordre n'est jamais envoyé.")
    for sym in cfg.symbols:
        for tf in (cfg.exec_tf, cfg.htf):
            for kind in ("bars", "history"):
                try:
                    df = getattr(b, kind)(sym, tf)
                    print(f"{kind:8s} {sym} {tf:4s}: {len(df)} bougies, {df['dt'].iloc[0]} -> {df['dt'].iloc[-1]}, trous {gap_report(df, tf)}")
                except DataError as e:
                    print(f"{kind:8s} {sym} {tf:4s}: {e}")
        try:
            s = b.spec(sym)
            print(f"Spécs {sym}: contrat {s.contract_size}, tick {s.tick_size} = {s.tick_value}, lot min {s.volume_min}, "
                  f"pas {s.volume_step}, spread {s.spread_points} pts")
        except DataError as e:
            print(f"Spécs {sym}: {e}")


def cmd_run(cfg, args):
    from .engine import Engine
    from .server import make_server
    eng = Engine(cfg)
    srv = make_server(eng, cfg.dashboard_host, cfg.dashboard_port)
    url = f"http://{cfg.dashboard_host}:{cfg.dashboard_port}"
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    print(f"Tableau de bord : {url}   (Ctrl+C pour arrêter)")
    print("Mode SIMULATION : aucun ordre n'est envoyé à MetaTrader 5.")
    if not args.no_browser:
        webbrowser.open(url)
    try:
        eng.run_forever()
    except KeyboardInterrupt:
        print("\nArrêt.")
    finally:
        eng.stop_event.set()
        srv.shutdown()


def cmd_backtest(cfg, args):
    ex, hx, spec = _load_hist(cfg, args)
    print(f"{args.symbol} {cfg.exec_tf}: {len(ex)} bougies ({ex['dt'].iloc[0]} -> {ex['dt'].iloc[-1]}), HTF {cfg.htf}: {len(hx)}")
    run = simulate(ex, hx, spec, cfg.strategy, cfg.risk, args.equity, cfg.exec_tf, cfg.htf)
    analysis = analyse_run(run, ex, cfg.strategy, args.equity)
    report = {"symbol": args.symbol, "exec_tf": cfg.exec_tf, "htf": cfg.htf, "equity": args.equity,
              "strategy": "A - continuation SMC confirmee", "params": asdict(cfg.strategy), "risk": asdict(cfg.risk),
              "spec": asdict(spec), "analysis": analysis, "run": run}
    path = save_report(report, cfg.data_dir, f"{args.symbol}_{cfg.exec_tf}")
    print(f"Signaux : {run['signals']}   bloqués : {run['blocked']}")
    for name, sp in analysis["splits"].items():
        _print_metrics(name.upper(), sp["metrics"])
    print(f"Rapport : {path}")


def _print_metrics(title, m):
    if not m.get("trades"):
        print(f"{title:11s}: aucun trade")
        return
    pf = f"{m['profit_factor']:.2f}" if m["profit_factor"] is not None else "n/a"
    print(f"{title:11s}: {m['trades']:4d} trades | gain {100 * m['win_rate']:.1f} % "
          f"(IC95 {100 * m['win_rate_ci95'][0]:.0f}-{100 * m['win_rate_ci95'][1]:.0f}) | PF {pf} | "
          f"espérance {m['expectancy_r']:+.3f} R | DD max {m['max_drawdown_pct']:.1f} % | net {m['net_profit']:+.2f}")


def cmd_optimize(cfg, args):
    ex, hx, spec = _load_hist(cfg, args)
    res = optimize(ex, hx, spec, cfg.strategy, cfg.risk, args.equity, cfg.exec_tf, cfg.htf)
    for r in res["results"]:
        print(f"{r['params']} train {r['train'].get('trades', 0)} tr, {r['train'].get('expectancy_r', 0):+.3f} R"
              f" | valid {r['validation'].get('trades', 0)} tr, {r['validation'].get('expectancy_r', 0):+.3f} R")
    out = Path(cfg.data_dir) / "params.candidate.json"
    out.write_text(json.dumps(res, ensure_ascii=False, indent=1, default=float), encoding="utf-8")
    print(f"Meilleur (train) : {res['best']['params'] if res['best'] else 'aucun'} -> "
          f"{'ACCEPTÉ par la validation' if res['accepted'] else 'REFUSÉ par la validation'}")
    print(f"Candidat : {out}  (python -m analyst promote pour l'activer)")


def cmd_promote(cfg, args):
    cand = Path(cfg.data_dir) / "params.candidate.json"
    if not cand.exists():
        sys.exit("Aucun candidat : lance d'abord optimize")
    res = json.loads(cand.read_text(encoding="utf-8"))
    if not res.get("accepted"):
        sys.exit("Refusé : le candidat n'a pas passé la validation. Paramètres actifs inchangés.")
    active = Path(cfg.data_dir) / "params.active.json"
    if active.exists():
        shutil.copy(active, active.with_suffix(".previous.json"))
    active.write_text(json.dumps(res["best"]["params"], indent=1), encoding="utf-8")
    print(f"Paramètres activés : {res['best']['params']}  (relance 'run' et refais un backtest complet)")


def main(argv=None):
    ap = argparse.ArgumentParser(prog="python -m analyst", description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--config", help="chemin de config.json")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("check")
    r = sub.add_parser("run")
    r.add_argument("--no-browser", action="store_true")
    for name in ("backtest", "optimize"):
        p = sub.add_parser(name)
        p.add_argument("--symbol", default=None)
        p.add_argument("--csv", help="historique de l'unité d'exécution (sinon : fichiers history_ de l'EA)")
        p.add_argument("--htf-csv", help="historique de l'unité supérieure")
        p.add_argument("--spec", help="JSON des spécifications du symbole")
        p.add_argument("--equity", type=float, default=10000.0)
    sub.add_parser("promote")
    args = ap.parse_args(argv)
    cfg = load_config(args.config)
    if getattr(args, "symbol", "x") is None:
        args.symbol = cfg.symbols[0]
    {"check": cmd_check, "run": cmd_run, "backtest": cmd_backtest, "optimize": cmd_optimize,
     "promote": cmd_promote}[args.cmd](cfg, args)


if __name__ == "__main__":
    main()
