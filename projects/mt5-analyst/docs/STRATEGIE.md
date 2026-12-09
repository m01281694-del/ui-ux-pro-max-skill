# Stratégie A — continuation SMC confirmée (multi-timeframe)

Règles définies pour ce projet : elles ne sont pas tirées d'une vidéo. Elles sont exécutées à
l'identique en direct et en backtest (`analyst/signals.py`).

## Définitions (`analyst/structure.py`)
- **Swing** : sommet (creux) dont le plus haut (plus bas) dépasse les 3 bougies de chaque côté.
  Il n'est **connu que 3 bougies après** : le moteur n'utilise jamais un swing avant sa confirmation.
- **BOS** : clôture au-delà du dernier swing dans le sens de la tendance. **CHoCH** : même cassure
  mais contre la tendance précédente (changement de caractère).
- **Order Block** : dernière bougie de sens opposé avant l'impulsion qui a fait le BOS/CHoCH.
- **FVG** : déséquilibre sur 3 bougies (`low[t] > high[t-2]` en haussier), taille ≥ 0,1 ATR.
- **Zone invalidée** : clôture au-delà de la zone. **Zone touchée** : le prix revient dedans.
- **Liquidity sweep** : mèche au-delà d'un swing puis clôture de retour à l'intérieur (faux breakout).
- **Supports/résistances** : regroupement des swings proches (tolérance 0,5 ATR), avec le nombre de contacts.

## Entrée ACHAT (vente = miroir exact)
Conditions **toutes obligatoires** :
1. Biais H1 haussier : structure H1 haussière **et** clôture H1 > EMA50 (bougies H1 clôturées uniquement).
2. Structure M5 haussière, avec un BOS/CHoCH haussier dans les 24 dernières bougies.
3. Le prix revient dans un OB ou un FVG haussier actif issu de cette impulsion, sans clôturer en dessous.
4. Bougie de rejet : clôture haussière dans la moitié haute de la bougie.

Confirmations secondaires, **au moins 2 sur 6** (`min_confluence`) :
RSI 14 entre 40 et 70 · histogramme MACD en hausse · clôture > VWAP · clôture > EMA50 ·
sweep d'un creux dans les 12 dernières bougies · volume > moyenne 20.

## Niveaux
- **Entrée** : ouverture de la bougie suivante (au prix ask).
- **Stop** : sous la zone ou la mèche de rejet, moins 0,2 ATR. Il doit mesurer entre 0,5 et 3 ATR, sinon pas de trade.
- **Objectif** : prochain sommet non cassé (liquidité). S'il n'y en a pas : 2R.
- **R/R minimum** : 1,5 ; en dessous, pas de trade.

## Sortie
Stop ou objectif touché · CHoCH/BOS opposé en M5 (sortie à l'ouverture suivante) · 96 bougies maximum.

## Paramètres optimisables
Seuls `min_confluence` et `min_rr` sont explorés par `optimize`, sur l'échantillon d'entraînement
uniquement. Ils ne sont activés que si la validation est positive. Plus il y a de paramètres
optimisés, plus le risque de surapprentissage est grand : c'est pour cela que la grille est petite.
