#!/usr/bin/env python3
"""Builds projects/azzo-pizzeria/index.html from template.html + menu data (single source for prices)."""
import html, sys, pathlib

TOMATE = [
    ("Anchois", 9, "Anchois, persillade."),
    ("Fromage", 9, "Emmental."),
    ("Moitié / Moitié", 9, "Moitié anchois, moitié fromage."),
    ("Mozza", 10, "Mozza, pesto."),
    ("Champignon", 10, "Champignons, emmental."),
    ("Poivron", 10, "Poivrons marinés, emmental."),
    ("Thon", 11, "Thon, emmental."),
    ("Napolitaine", 11, "Anchois, emmental."),
    ("Chorizo", 11, "Chorizo, emmental."),
    ("Royale", 12, "Jambon, champignons, emmental."),
    ("Merguez", 12, "Merguez fraîche, emmental."),
    ("Marseillaise", 12, "Anchois, tomates cerise, mozza, pesto."),
    ("Italienne", 12, "Jambon cru, tomate cerise, mozza, pesto."),
    ("Végétarienne", 12, "Poivrons marinés, oignons caramélisés, champignons, persillade, emmental."),
    ("Corsica", 13, "Figatelli, brousse, persillade, emmental."),
    ("Indienne", 13, "Épice curry, poulet, poivrons marinés, oignons caramélisés, emmental."),
    ("Serano", 13, "Jambon cru, brousse, pesto, pignons de pin, mozza."),
    ("Arménienne", 14, "Viande hachée cuisinée, poivrons marinés, persillade."),
    ("Gourmet", 14, "Viande hachée, roquefort, persillade, emmental."),
    ("4 Fromages", 14, "Mozza, fromage de chèvre, roquefort, emmental."),
    ("La Carnivore", 14, "Viande hachée, merguez fraîche, poulet, emmental."),
]
CREME = [
    ("Pissaladière", 10, "Anchois, oignons caramélisés."),
    ("Crémière", 11, "Lardons, oignons caramélisés, emmental."),
    ("Royale Blanche", 12, "Jambon, champignons, emmental."),
    ("Océane", 12, "Thon, oignons caramélisés, persillade, emmental."),
    ("Chèvre Miel", 13, "Fromage de chèvre, miel, persillade, emmental."),
    ("Serano Blanche", 13, "Jambon cru, pesto, pignons de pin, mozza."),
    ("Curry", 13, "Crème de curry, poulet, oignons caramélisés, emmental."),
    ("Forestière", 13, "Poulet, champignons, oignons caramélisés, emmental."),
    ("Gourmet Blanche", 14, "Viande hachée, roquefort, persillade, emmental."),
    ("Fromagère", 14, "Mozza, fromage de chèvre, roquefort, emmental."),
    ("Boursin", 14, "Crème de Boursin, poulet, champignons, emmental."),
    ("Norvégienne", 14, "Crème d'aneth, saumon fumé, zest de citron, emmental."),
    ("Tartiflette", 14, "Pomme de terre, lardon, oignons caramélisés, reblochon, emmental."),
    ("Super Norvégienne", 15, "Saumon fumé, brousse, persillade, pignons de pin, mozza."),
    # Pizza du mois: description editable by the restaurant (see data-editable)
    ("Pizza du mois", 15, "Une pizza différente chaque mois avec des produits d'exception."),
]
BOISSONS = [
    ("Canette soda", "2 €", "Coca-Cola, Coca-Cola Zero, Coca-Cola Cherry, Ice Tea, Schweppes Agrumes, etc."),
    ("Bouteille soda", "3,50 €", "Coca-Cola, Coca-Cola Zero, Ice Tea, Orangina."),
    ("Bouteille de vin", "8 €", "Rouge, rosé."),
    ("Bouteille d'eau", "1,50 €", ""),
]
DESSERTS = [
    ("Tiramisu", "4 €", "Parfums : Spéculoos, Nutella, Oreo. D'autres parfums selon les disponibilités du moment."),
]

e = html.escape


def item(name, price, desc, special=False):
    p = f"{price} €" if isinstance(price, int) else price
    cls = "dish dish--special" if special else "dish"
    extra = ' <span class="dish__tag">Chaque mois</span>' if special else ""
    d = f'<p class="dish__desc">{e(desc)}</p>' if desc else ""
    attr = ' id="pizza-du-mois" data-editable="pizza-du-mois"' if special else ""
    return (f'<li class="{cls}"{attr}><div class="dish__row"><h4 class="dish__name">{e(name)}{extra}</h4>'
            f'<span class="dish__dots" aria-hidden="true"></span>'
            f'<span class="dish__price">{e(p)}</span></div>{d}</li>')


def block(items):
    return "\n".join(item(n, p, d, special=(n == "Pizza du mois")) for n, p, d in items)


root = pathlib.Path(sys.argv[1])
tpl = (pathlib.Path(__file__).parent / "template.html").read_text(encoding="utf-8")
out = (tpl.replace("<!--MENU_TOMATE-->", block(TOMATE))
          .replace("<!--MENU_CREME-->", block(CREME))
          .replace("<!--MENU_BOISSONS-->", block(BOISSONS))
          .replace("<!--MENU_DESSERTS-->", block(DESSERTS))
          .replace("{{N_TOMATE}}", str(len(TOMATE)))
          .replace("{{N_CREME}}", str(len(CREME))))
assert "<!--MENU" not in out and "{{" not in out
(root / "index.html").write_text(out, encoding="utf-8")
print("written", len(out), "bytes;", len(TOMATE), "tomate,", len(CREME), "crème")
