"""Serveur local du tableau de bord (127.0.0.1 uniquement) : fichiers statiques + API JSON."""
from __future__ import annotations

import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from .config import PROJECT_DIR

DASHBOARD_DIR = PROJECT_DIR / "dashboard"


class Handler(SimpleHTTPRequestHandler):
    engine = None

    def log_message(self, *args):  # silencieux
        pass

    def _json(self, payload, code: int = 200):
        body = json.dumps(payload, ensure_ascii=False, default=float).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split("?")[0]
        eng = self.engine
        if path == "/api/state":
            return self._json(eng.snapshot() if eng else {"error": "moteur arrêté"})
        if path == "/api/journal":
            return self._json(eng.journal.recent_decisions(200) if eng else [])
        if path == "/api/trades":
            return self._json(eng.journal.closed_trades(500) if eng else [])
        if path == "/api/backtest":
            rep = Path(eng.cfg.data_dir) / "reports" / "latest.json" if eng else None
            if rep and rep.exists():
                data = json.loads(rep.read_text(encoding="utf-8"))
                data.get("run", {}).pop("trades", None)
                return self._json(data)
            return self._json({"error": "Aucun backtest. Lance : python -m analyst backtest"})
        if path.startswith("/api/"):
            return self._json({"error": "inconnu"}, 404)
        return super().do_GET()


def make_server(engine, host: str = "127.0.0.1", port: int = 8765) -> ThreadingHTTPServer:
    if host not in ("127.0.0.1", "localhost"):
        raise ValueError("Le tableau de bord n'écoute que sur la machine locale")
    handler = partial(Handler, directory=str(DASHBOARD_DIR))
    Handler.engine = engine
    return ThreadingHTTPServer((host, port), handler)
