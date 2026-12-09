# MT5 Analyst — analyse de marché et paper trading connectés à MetaTrader 5

Système d'analyse technique (Price Action, Smart Money Concepts, indicateurs) qui lit les
données **réelles** de ton terminal MetaTrader 5, produit des décisions
`ACHAT / VENTE / ATTENTE / SORTIE` avec entrée, stop, objectif et R/R, **simule** les positions
(paper trading), les journalise, et les mesure par backtest train / validation / test.

> **Simulation uniquement.** Aucun composant ne peut passer d'ordre : l'EA MT5 ne contient
> aucune fonction de trading, et le moteur Python exécute les positions dans un courtier fictif
> en mémoire. Sur un compte réel, le système affiche l'analyse mais n'agit jamais.

## Sommaire
1. [Ce qui a été construit](#1-ce-qui-a-été-construit)
2. [Architecture](#2-architecture)
3. [Installation sur Mac](#3-installation-sur-mac)
4. [Démarrage](#4-démarrage)
5. [Backtest et validation](#5-backtest-et-validation)
6. [Gestion du risque](#6-gestion-du-risque)
7. [Limites connues — à lire](#7-limites-connues)
8. [À propos des deux vidéos](#8-à-propos-des-deux-vidéos)

## 1. Ce qui a été construit

| Composant | Fichier | État |
|---|---|---|
| Pont de données MT5 (EA, lecture seule) | `mql5/MT5Bridge.mq5` | écrit, **non compilé ici** (pas de MetaEditor sur ce serveur) |
| Lecture / validation des données | `analyst/data.py` | testé |
| Indicateurs : EMA, SMA, RSI (Wilder), MACD, ATR, Bollinger, VWAP de session, volume | `analyst/indicators.py` | testé |
| Structure : swings, BOS, CHoCH, Order Blocks, FVG, liquidity sweeps, supports/résistances | `analyst/structure.py` | testé |
| Stratégie A + scénarios haussier/baissier/neutre + détection accélérations, cassures, faux breakouts | `analyst/signals.py` | testé |
| Gestion du risque | `analyst/risk.py` | testé |
| Courtier simulé | `analyst/paper.py` | testé |
| Backtest, métriques, découpage, calibration, optimisation contrôlée | `analyst/backtest.py` | testé |
| Journal SQLite | `analyst/journal.py` | testé |
| Boucle temps réel | `analyst/engine.py` | testé avec des fichiers identiques à ceux de l'EA |
| Tableau de bord web | `dashboard/` + `analyst/server.py` | testé (navigateur automatisé) |

Tests : `python -m pytest -q` (29 tests). Ils incluent un test **anti-biais d'anticipation**
(les décisions ne changent pas quand on supprime les bougies futures) et un **garde-fou** :
sur une marche aléatoire, la stratégie ne doit montrer aucune espérance significative.

## 2. Architecture

```
┌──────────────── MetaTrader 5 (Mac / Wine) ─────────────────┐
│  EA MT5Bridge.mq5  (timer 5 s, AUCUN ordre)                │
│   écrit  -> Common/Files/MT5Bridge/                         │
│     bars_<SYM>_<TF>.csv     1000 bougies CLÔTURÉES          │
│     history_<SYM>_<TF>.csv  long historique (backtest)      │
│     symbol_<SYM>.json       bid/ask, spread, lot min, tick  │
│     account.json            compte, mode DÉMO/RÉEL, heure   │
│   lit    <- analysis_<SYM>.txt  -> affiché sur le graphique │
└───────────────────────────┬────────────────────────────────┘
                            │ fichiers (écriture atomique)
┌───────────────────────────▼────────────────────────────────┐
│  Moteur Python  (python -m analyst run)                     │
│   data -> indicators -> structure -> signals (décision)     │
│        -> risk (filtres, taille) -> paper (simulation)      │
│        -> journal (SQLite) -> état JSON                      │
│  Serveur local 127.0.0.1:8765 -> tableau de bord            │
└─────────────────────────────────────────────────────────────┘
```

**Pourquoi un pont par fichiers et pas le module Python `MetaTrader5` ?**
Le module officiel `MetaTrader5` ne fonctionne que sous **Windows** : il ne s'installe pas sur
macOS. Sur Mac, MT5 tourne dans une couche Wine fournie par MetaQuotes. Un EA qui écrit dans le
dossier `Common/Files` est la méthode la plus fiable sur Mac : elle ne demande ni DLL, ni socket,
ni autorisation `WebRequest`. L'écriture est atomique (fichier temporaire puis renommage) : le
moteur ne lit jamais un fichier à moitié écrit. Si l'EA s'arrête, le moteur le détecte (plus de
mise à jour depuis 30 s) et se bloque en ATTENTE.

**Même code en direct et en backtest.** `Analyzer` rejoue les bougies une à une. Une décision
prise à la clôture d'une bougie est exécutée (en simulation) à l'ouverture de la suivante, au prix
ask pour un achat. Si le stop et l'objectif sont touchés dans la même bougie, c'est le stop qui
compte. Un gap au-delà du stop sort au prix d'ouverture.

## 3. Installation sur Mac

### 3.1 MetaTrader 5
1. Installe **MetaTrader 5 pour macOS** (site de MetaQuotes ou de ton broker).
2. Connecte-toi à un compte **DÉMO** (ActivTrades : *Fichier > Ouvrir un compte > démo*).

### 3.2 L'EA MT5Bridge
1. Dans MT5 : **Fichier > Ouvrir le dossier des données**. Le Finder s'ouvre.
2. Copie `mql5/MT5Bridge.mq5` dans `MQL5/Experts/`.
3. Ouvre **MetaEditor** (touche F4 ou icône), ouvre `MT5Bridge.mq5` et clique **Compiler**.
   Il doit afficher `0 errors`. Si une erreur apparaît, envoie-moi le message exact.
4. Dans MT5, ouvre un graphique **XAUUSD**. Fais glisser `MT5Bridge` depuis le Navigateur
   (*Expert Advisors*) sur le graphique.
5. Paramètres de l'EA :
   - `InpSymbols` : le nom **exact** du symbole chez ton broker (`XAUUSD`, ou `GOLD` chez
     certains brokers : regarde dans le Market Watch).
   - `InpHistoryBars` : mets **50000** la première fois pour exporter l'historique du backtest.
     Ensuite tu peux remettre 0. Pour obtenir plus d'historique, augmente
     *Outils > Options > Graphiques > Nombre max de barres*.
   - Laisse le bouton **Algo Trading désactivé** : l'EA n'en a pas besoin, et c'est une
     protection de plus.
6. Onglet **Experts** en bas : l'EA affiche le chemin du dossier d'échange, par exemple
   `.../Terminal/Common/Files/MT5Bridge`. Note-le.

### 3.3 Python
Ouvre l'application **Terminal** du Mac :
```bash
# Python 3.10 ou plus récent (python.org ou : brew install python)
python3 --version

cd chemin/vers/projects/mt5-analyst
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m pytest -q          # doit afficher : 29 passed
```

### 3.4 Configuration
```bash
cp config.example.json config.json     # ajuste symbols, exec_tf, htf, risk...
```
Le dossier MT5Bridge est cherché automatiquement dans
`~/Library/Application Support/net.metaquotes.wine.metatrader5/drive_c/users/*/AppData/Roaming/MetaQuotes/Terminal/Common/Files/MT5Bridge`.
S'il n'est pas trouvé, indique le chemin affiché par l'EA :
```bash
export MT5_BRIDGE_DIR="/chemin/affiché/par/l'EA/MT5Bridge"
```

## 4. Démarrage
```bash
source .venv/bin/activate
python -m analyst check       # 1) diagnostic : connexion, compte DÉMO/RÉEL, bougies, spécs
python -m analyst backtest    # 2) backtest sur l'historique exporté (recommandé avant tout)
python -m analyst run         # 3) moteur + tableau de bord -> http://127.0.0.1:8765
```
Le tableau de bord affiche :
- l'état de la connexion MT5 et le mode du compte ;
- le graphique avec l'EMA50, le VWAP, les zones OB/FVG et les niveaux des positions ;
- la décision et le détail de chaque confirmation ;
- les scénarios, les signaux, les supports/résistances ;
- le compte simulé, les positions, l'historique, le journal et la performance du backtest.

La même analyse s'affiche aussi en texte sur le graphique MT5.

Pour bloquer les annonces économiques, copie `news_blackout.example.csv` vers
`data/news_blackout.csv` et ajoute les fenêtres en **heure serveur MT5** (CPI, NFP, Fed...).

## 5. Backtest et validation
```bash
python -m analyst backtest --equity 10000      # capital fictif
python -m analyst backtest --equity 40         # ton capital réel : montre ce que la taille min. de lot bloque
python -m analyst backtest --csv m5.csv --htf-csv h1.csv --spec spec.json   # autres données
python -m analyst optimize                     # cherche min_confluence / min_rr sur TRAIN
python -m analyst promote                      # active seulement si la VALIDATION est positive (>= 20 trades)
```
- **Découpage chronologique** : 60 % entraînement, 20 % validation, 20 % test. Pas de mélange
  aléatoire : on ne s'entraîne jamais sur le futur.
- **Métriques** : nombre de trades, taux de gain (avec intervalle de confiance à 95 %), Profit
  Factor, espérance en R et en argent, drawdown max, gains/pertes moyens, résultats par sens.
  Les signaux bloqués sont comptés par motif.
- **Probabilités** : le tableau de bord n'invente aucun pourcentage. Il affiche la **fréquence
  de gain observée sur l'échantillon de test** pour le même sens et le même score de confluence,
  avec son intervalle de confiance. Il la marque « non fiable » sous 30 trades, et « non calibré »
  sans backtest du même symbole.
- **Pas de changement silencieux** : `optimize` écrit un *candidat* ; seul `promote` l'active,
  et uniquement si la validation passe. L'ancien jeu est sauvegardé (`params.active.previous.json`).

## 6. Gestion du risque
Elle s'applique à chaque signal, en direct comme en backtest :
- **Taille** = risque % × capital ÷ perte par lot au stop (`tick_value` réel de MT5).
  **Si le lot minimum dépasse le risque autorisé → refus.** Avec 40 € sur l'or, presque tous
  les trades sont refusés à 1 % : c'est voulu.
- **Exposition** : 1 position par symbole, risque cumulé ≤ 2 %.
- **Limites journalières** : perte ≤ 3 % du capital, 2 pertes au maximum → arrêt jusqu'au
  lendemain.
- **Après 3 pertes d'affilée**, le risque est divisé par 2. Il n'est **jamais augmenté**.
- **Spread** ≤ 0,25 ATR ; **volatilité** : blocage si l'ATR est au-dessus du 97e percentile
  (news) ou sous le 5e.
- **Signaux contradictoires** (achat et vente valides en même temps) → ATTENTE.
- **Données** : EA silencieux, fichier manquant, bougie incohérente, données figées
  (marché fermé) → ATTENTE.
- **Annonces** : fenêtres d'exclusion manuelles (`data/news_blackout.csv`).
- **Aucune position sans Stop Loss** : le courtier simulé refuse l'ouverture.
- **Journal** : chaque décision (avec ses contrôles et ses blocages) et chaque trade sont
  enregistrés dans `data/journal.db`.

## 7. Limites connues
- **L'EA n'a pas été compilé ni exécuté ici** : il n'existe ni MetaEditor ni MT5 sur le serveur de
  développement. Le format de ses fichiers est reproduit à l'identique dans les tests, mais la
  première compilation et le premier lancement se feront chez toi. Envoie-moi toute erreur.
- **Pas encore testé sur de vraies cotations** : les tests utilisent des données synthétiques
  (marches aléatoires). Les résultats de ta stratégie sur l'or ne seront connus qu'après
  `python -m analyst backtest` sur ton historique MT5. **Rien ne garantit qu'ils seront positifs.**
- **Pas de calendrier économique automatique** : aucune source fiable et gratuite n'est intégrée.
  Les fenêtres d'annonces se saisissent à la main.
- **Swaps non comptés.** La commission se configure (`commission_per_lot`). En backtest, la
  valeur du tick est celle du moment de l'export : sur un compte en EUR, elle varie en réalité
  avec l'EUR/USD.
- **Spread** : le backtest utilise le spread enregistré par MT5 dans chaque bougie (souvent un
  minimum), pas le spread réel tick par tick. Les résultats réels seront un peu moins bons.
- **Heures** : toutes les heures affichées sont en **heure serveur MT5**.
- **Une seule stratégie** (A). Ses règles sont décrites dans [`docs/STRATEGIE.md`](docs/STRATEGIE.md).

## 8. À propos des deux vidéos
**Aucune vidéo n'était jointe à la demande** : seule une capture d'écran de positions MT5 a été
reçue. Par conséquent :
- la **stratégie n'est pas déduite de la vidéo 1**. Ce sont des règles explicites, choisies et
  documentées comme telles, puis mesurées par backtest. Pour reproduire la logique de la vidéo,
  il faut la vidéo, ou au minimum des captures des moments d'entrée et de sortie avec l'unité de
  temps, les indicateurs visibles et les annotations ;
- **l'intégration n'est pas copiée de la vidéo 2**. C'est l'architecture la plus fiable sur Mac
  (voir §2). Si la vidéo montre une autre méthode (module `MetaTrader5` sous Windows, socket,
  serveur MCP...), le moteur peut s'y brancher : seul `analyst/data.py` (classe `Bridge`) serait à
  remplacer.
