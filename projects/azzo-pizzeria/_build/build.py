#!/usr/bin/env python3
"""Génère le site AZZO PIZZERIA : python3 _build/build.py

Source unique pour la carte (prix, compositions) et les infos de l'établissement.
Produit index.html, mentions-legales.html, confidentialite.html, 404.html,
sitemap.xml, robots.txt, site.webmanifest et les images optimisées (via images.py).
"""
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



# ---------------------------------------------------------------------------
# À COMPLÉTER PAR LE PROPRIÉTAIRE — laissé vide tant que l'information n'est pas confirmée.
# Tout champ vide s'affiche sur le site comme « [À compléter : …] ».
# ---------------------------------------------------------------------------
SITE_URL = ""  # ex. "https://www.azzo-pizzeria.fr" (sans / final) — active canonical, og:url, sitemap
LEGAL = {
    "denomination": "",        # nom de l'exploitant ou dénomination sociale
    "forme": "",               # ex. SAS, SARL, EI, micro-entreprise
    "capital": "",             # ex. « 1 000 € » (sociétés uniquement)
    "siege": "",               # adresse du siège social, si différente de l'établissement
    "siren": "",
    "siret": "",
    "rcs": "",                 # ex. « RCS Aix-en-Provence 123 456 789 »
    "tva": "",                 # n° de TVA intracommunautaire
    "email": "",               # e-mail de contact (droits RGPD, réclamations)
    "directeur": "",           # directeur / directrice de la publication
    "hebergeur_nom": "",
    "hebergeur_adresse": "",
    "hebergeur_tel": "",
    "credits_photos": "",      # auteur des photographies
}
ADDRESS = ("159 avenue François-Mitterrand", "13170", "Les Pennes-Mirabeau")
PHONES = (("04 58 28 73 42", "+33458287342"), ("06 51 42 25 91", "+33651422591"))

import json, re, sys as _sys
HERE = pathlib.Path(__file__).resolve().parent
ROOT = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else HERE.parent
_sys.path.insert(0, str(HERE))
import images  # noqa: E402
from PIL import Image  # noqa: E402

MAN = images.run()


def picture(name, alt, sizes, attrs):
    m = MAN[name]
    srcset = ", ".join(f"{v['src']} {v['w']}w" for v in m["webp"])
    avif = ", ".join(f"{v['src']} {v['w']}w" for v in m.get("avif", []))
    return ((f'<picture><source type="image/avif" srcset="{avif}" sizes="{sizes}">' if avif else '<picture>') +
            f'<source type="image/webp" srcset="{srcset}" sizes="{sizes}">'
            f'<img src="{m["jpg"]}" width="{m["jpg_w"]}" height="{m["jpg_h"]}" alt="{e(alt)}" {attrs}></picture>')


def bg(name, maxw=None):
    m = MAN[name]
    vs = [v for v in m["webp"] if not maxw or v["w"] <= int(maxw)] or m["webp"][:1]
    best = vs[-1]["src"]
    return f'url({m["jpg"]});background-image:image-set(url({best}) type("image/webp"),url({m["jpg"]}) type("image/jpeg"))'


def preload(name, sizes, media=None):
    m = MAN[name]
    kind = "avif" if m.get("avif") else "webp"
    srcset = ", ".join(f"{v['src']} {v['w']}w" for v in m[kind])
    mq = f' media="{media}"' if media else ""
    return f'<link rel="preload" as="image" type="image/{kind}" imagesrcset="{srcset}" imagesizes="{sizes}"{mq} fetchpriority="high">'


# ---------- film de l'accueil (vidéo générée par IA, voir _build/film/make_film.py) ----------
FILM = json.loads((ROOT / "assets" / "film" / "film.json").read_text(encoding="utf-8"))
RM = "(prefers-reduced-motion: reduce)"
# film large : écran large, ou écran couché (téléphone en paysage) ; le script de l'accueil suit les mêmes règles
WIDE = ("(min-width:1021px)", "(min-aspect-ratio:5/4)")


def film(key):
    """{{FILM:json}} : cadence, durée, coupes et fichiers du film (tailles x formats), lus par le script de l'accueil."""
    if key != "json":
        raise KeyError(key)
    return e(json.dumps({k: FILM[k] for k in ("fps", "duration", "cuts", "wide", "square")}, separators=(",", ":")))


def poster(alt):
    """Affiche du film : sa 1re image, en format large sur ordinateur et carré sur mobile.
    Pour qui a désactivé les animations, la part qui file à la place (le film ne démarre pas tout seul)."""
    def srcset(name, kind):
        return ", ".join(f"{v['src']} {v['w']}w" for v in MAN[name][kind])
    rows = ((", ".join(f"{RM} and {w}" for w in WIDE), "film-still", "100vw"), (RM, "film-still-sq", "120vw"),
            (", ".join(WIDE), "film-poster", "100vw"), (None, "film-poster-sq", "120vw"))
    out = ['<picture class="hero__poster">']
    for media, name, sizes in rows:
        mq = f' media="{media}"' if media else ""
        for kind in ("avif", "webp"):
            out.append(f'<source{mq} type="image/{kind}" srcset="{srcset(name, kind)}" sizes="{sizes}">')
    j = MAN["film-poster-sq"]
    out.append(f'<img src="{j["jpg"]}" width="{j["jpg_w"]}" height="{j["jpg_h"]}" alt="{e(alt)}" fetchpriority="high"></picture>')
    return "".join(out)


def price_num(p):
    return f"{p}.00" if isinstance(p, int) else p.replace(" €", "").replace(",", ".")


def section(name, items):
    return {"@type": "MenuSection", "name": name, "hasMenuItem": [
        {"@type": "MenuItem", "name": n, **({"description": d} if d else {}),
         "offers": {"@type": "Offer", "price": price_num(p), "priceCurrency": "EUR"}} for n, p, d in items]}


def jsonld():
    data = {
        "@context": "https://schema.org",
        "@type": "Restaurant",
        "name": "AZZO PIZZERIA",
        "slogan": "Le goût de l'Italie à chaque bouchée",
        "description": "Pizzeria aux Pennes-Mirabeau : pizzas sauce tomate et crème fraîche, à emporter ou en livraison, tous les soirs de 17h à 23h.",
        "servesCuisine": ["Pizza", "Italienne"],
        "priceRange": "€",
        "currenciesAccepted": "EUR",
        "telephone": PHONES[0][1],
        "contactPoint": [{"@type": "ContactPoint", "telephone": t, "contactType": "commandes", "availableLanguage": "French"} for _, t in PHONES],
        "address": {"@type": "PostalAddress", "streetAddress": ADDRESS[0], "postalCode": ADDRESS[1],
                    "addressLocality": ADDRESS[2], "addressRegion": "Provence-Alpes-Côte d'Azur", "addressCountry": "FR"},
        "openingHoursSpecification": [{"@type": "OpeningHoursSpecification",
                                       "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
                                       "opens": "17:00", "closes": "23:00"}],
        "acceptsReservations": False,
        "hasMenu": {"@type": "Menu", "name": "La carte AZZO", "hasMenuSection": [
            section("Pizzas sauce tomate", TOMATE), section("Pizzas crème fraîche", CREME),
            section("Boissons", BOISSONS), section("Desserts", DESSERTS)]},
    }
    if SITE_URL:
        data["url"] = SITE_URL + "/"
        data["image"] = SITE_URL + "/assets/og-image.jpg"
        data["hasMenu"]["url"] = SITE_URL + "/#carte"
    return '<script type="application/ld+json">\n' + json.dumps(data, ensure_ascii=False, indent=1) + "\n</script>"


def fill(tpl, page="/"):
    out = tpl
    out = re.sub(r"\{\{IMG:([\w-]+)\|([^|]*)\|([^|]*)\|([^}]*)\}\}", lambda m: picture(*m.groups()), out)
    out = re.sub(r"\{\{BG:([\w-]+)(?::(\d+))?\}\}", lambda m: bg(m.group(1), m.group(2)), out)
    out = re.sub(r"\{\{PRELOAD:([\w-]+)\|([^|}]*)(?:\|([^}]*))?\}\}", lambda m: preload(*m.groups()), out)
    out = re.sub(r"\{\{FILM:(\w+)\}\}", lambda m: film(m.group(1)), out)
    out = re.sub(r"\{\{POSTER:([^}]*)\}\}", lambda m: poster(m.group(1)), out)
    canon = f'<link rel="canonical" href="{SITE_URL}{page}">\n<meta property="og:url" content="{SITE_URL}{page}">\n' if SITE_URL else ""
    out = out.replace("{{CANONICAL}}", canon).replace("{{ABS}}", SITE_URL + "/" if SITE_URL else "")
    return out


# ---------- index ----------
tpl = (HERE / "template.html").read_text(encoding="utf-8")
out = (tpl.replace("<!--MENU_TOMATE-->", block(TOMATE))
          .replace("<!--MENU_CREME-->", block(CREME))
          .replace("<!--MENU_BOISSONS-->", block(BOISSONS))
          .replace("<!--MENU_DESSERTS-->", block(DESSERTS))
          .replace("{{N_TOMATE}}", str(len(TOMATE)))
          .replace("{{N_CREME}}", str(len(CREME)))
          .replace("{{JSONLD}}", jsonld()))
out = fill(out)
assert "<!--MENU" not in out and "{{" not in out, re.findall(r"\{\{[^}]*\}\}", out)[:3]
(ROOT / "index.html").write_text(out, encoding="utf-8")

# ---------- pages secondaires ----------
def todo(key, label):
    v = LEGAL.get(key, "")
    return e(v) if v else f'<span class="todo">[À compléter : {e(label)}]</span>'


ptpl = (HERE / "page.html").read_text(encoding="utf-8")
faces = re.search(r"<style>\n(.*?)\n:root\{", tpl, re.S).group(1)


def page(fname, title, desc, body, robots="index,follow"):
    html_ = (ptpl.replace("{{TITLE}}", e(title)).replace("{{DESC}}", e(desc)).replace("{{BODY}}", body)
             .replace("{{FACES}}", faces).replace("{{ROBOTS}}", robots))
    html_ = fill(html_, "/" + ("" if fname == "index.html" else fname))
    assert "{{" not in html_, fname
    (ROOT / fname).write_text(html_, encoding="utf-8")


tel_links = " ou ".join(f'<a href="tel:{t}">{d}</a>' for d, t in PHONES)
addr = f"{ADDRESS[0]}, {ADDRESS[1]} {ADDRESS[2]}"

page("mentions-legales.html", "Mentions légales | AZZO PIZZERIA",
     "Mentions légales du site d'AZZO PIZZERIA, pizzeria aux Pennes-Mirabeau.", f"""
<h1>Mentions légales</h1>
<p class="intro">Conformément à l'article 6 de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l'économie numérique (LCEN), voici les informations relatives à l'éditeur et à l'hébergeur de ce site.</p>

<h2>Éditeur du site</h2>
<dl>
<dt>Nom commercial</dt><dd>AZZO PIZZERIA</dd>
<dt>Exploitant / dénomination sociale</dt><dd>{todo("denomination", "nom de l'exploitant ou dénomination sociale")}</dd>
<dt>Forme juridique</dt><dd>{todo("forme", "forme juridique (SAS, SARL, EI…)")}{(" au capital de " + e(LEGAL["capital"])) if LEGAL["capital"] else ""}</dd>
<dt>Adresse de l'établissement</dt><dd>{addr}</dd>
<dt>Siège social</dt><dd>{todo("siege", "adresse du siège social, si différente de l'établissement")}</dd>
<dt>SIREN</dt><dd>{todo("siren", "numéro SIREN")}</dd>
<dt>SIRET</dt><dd>{todo("siret", "numéro SIRET de l'établissement")}</dd>
<dt>Immatriculation</dt><dd>{todo("rcs", "RCS ou RNE, si applicable")}</dd>
<dt>N° TVA intracommunautaire</dt><dd>{todo("tva", "numéro de TVA, si applicable")}</dd>
<dt>Téléphone</dt><dd>{tel_links}</dd>
<dt>E-mail</dt><dd>{todo("email", "adresse e-mail de contact")}</dd>
<dt>Directeur de la publication</dt><dd>{todo("directeur", "nom du directeur ou de la directrice de la publication")}</dd>
</dl>

<h2>Hébergeur</h2>
<dl>
<dt>Nom / raison sociale</dt><dd>{todo("hebergeur_nom", "nom de l'hébergeur")}</dd>
<dt>Adresse</dt><dd>{todo("hebergeur_adresse", "adresse de l'hébergeur")}</dd>
<dt>Téléphone</dt><dd>{todo("hebergeur_tel", "téléphone de l'hébergeur")}</dd>
</dl>

<h2>Propriété intellectuelle</h2>
<p>L'ensemble des éléments de ce site (textes, logo, nom AZZO PIZZERIA, photographies, mise en page) est protégé par le droit de la propriété intellectuelle. Toute reproduction, représentation ou diffusion, totale ou partielle, sans l'autorisation écrite de l'éditeur est interdite (articles L. 335-2 et suivants du Code de la propriété intellectuelle).</p>
<p>Crédits photographiques&nbsp;: {todo("credits_photos", "auteur des photographies")}.</p>
<p>Polices de caractères&nbsp;: Bodoni Moda et Manrope, distribuées sous licence SIL Open Font License 1.1, hébergées sur ce site.</p>

<h2>Informations commerciales</h2>
<p>Les prix affichés sur la carte sont indiqués en euros. Les commandes se font uniquement par téléphone&nbsp;; aucun paiement n'est réalisé sur ce site. Les offres présentées (3 pizzas achetées&nbsp;: 1 bouteille de Coca-Cola offerte&nbsp;; 10 pizzas achetées&nbsp;: 1 pizza gratuite au choix, sauf pizza du mois) sont celles communiquées par l'établissement.</p>
<p>L'abus d'alcool est dangereux pour la santé, à consommer avec modération. La vente d'alcool est interdite aux mineurs.</p>

<h2>Données personnelles</h2>
<p>Voir la <a href="confidentialite.html">politique de confidentialité</a>.</p>
""")

page("confidentialite.html", "Politique de confidentialité | AZZO PIZZERIA",
     "Politique de confidentialité et cookies du site d'AZZO PIZZERIA.", f"""
<h1>Politique de confidentialité</h1>
<p class="intro">Ce site est une vitrine&nbsp;: il ne comporte ni formulaire, ni compte client, ni paiement en ligne, ni outil de mesure d'audience. Cette page explique les rares données concernées et vos droits, conformément au Règlement général sur la protection des données (RGPD) et à la loi Informatique et Libertés.</p>

<h2>Responsable du traitement</h2>
<p>AZZO PIZZERIA — {todo("denomination", "nom de l'exploitant ou dénomination sociale")}, {addr}. Contact&nbsp;: {todo("email", "adresse e-mail de contact")} ou {tel_links}.</p>

<h2>Données collectées par le site</h2>
<ul>
<li><strong>Aucun cookie</strong> n'est déposé par le site lui-même, et aucune donnée n'est collectée via un formulaire.</li>
<li><strong>Journaux techniques de l'hébergeur</strong>&nbsp;: comme pour tout site, l'hébergeur peut enregistrer l'adresse IP, la date et la page consultée, pour assurer la sécurité et le bon fonctionnement du service. Durée de conservation&nbsp;: {todo("", "durée fixée par l'hébergeur (souvent 12 mois maximum)")}.</li>
<li><strong>Polices de caractères</strong>&nbsp;: elles sont hébergées sur ce site&nbsp;; aucune requête n'est envoyée à Google Fonts.</li>
</ul>

<h2 id="google-maps">Carte Google Maps</h2>
<p>Le plan d'accès n'est chargé <strong>que si vous cliquez</strong> sur «&nbsp;Afficher la carte&nbsp;». Il est alors fourni par Google (Google Ireland Limited), qui peut collecter votre adresse IP et déposer des cookies selon sa propre politique&nbsp;: <a href="https://policies.google.com/privacy?hl=fr" target="_blank" rel="noopener">policies.google.com/privacy</a>. Sans ce clic, aucun contenu Google n'est chargé. Le lien «&nbsp;Ouvrir l'itinéraire dans Google Maps&nbsp;» vous dirige vers le site de Google.</p>

<h2>Commandes par téléphone</h2>
<p>Les commandes passées par téléphone (nom, numéro, adresse de livraison) sont traitées par l'établissement uniquement pour préparer et livrer votre commande. {todo("", "durée de conservation de ces informations, à préciser par l'établissement")}</p>

<h2>Vos droits</h2>
<p>Vous disposez d'un droit d'accès, de rectification, d'effacement, de limitation, d'opposition et de portabilité de vos données. Pour les exercer, contactez&nbsp;: {todo("email", "adresse e-mail de contact")}. Si vous estimez que vos droits ne sont pas respectés, vous pouvez adresser une réclamation à la CNIL&nbsp;: <a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noopener">www.cnil.fr</a>.</p>

<h2>Mise à jour</h2>
<p>Cette politique pourra être modifiée si le site évolue (formulaire, commande en ligne, mesure d'audience…). Un bandeau de consentement aux cookies devra alors être ajouté si des cookies non essentiels sont utilisés.</p>
""")

page("404.html", "Page introuvable | AZZO PIZZERIA", "Cette page n'existe pas.", f"""
<h1>Page introuvable</h1>
<p class="intro">Cette page n'existe pas ou a été déplacée. Votre pizza, elle, vous attend toujours.</p>
<p class="cta"><a class="btn" href="./">Retour à l'accueil</a> <a class="btn btn--line" href="./#carte">Voir la carte</a> <a class="btn btn--line" href="tel:{PHONES[0][1]}">Appeler le {PHONES[0][0]}</a></p>
""", robots="noindex")

# ---------- fichiers techniques ----------
base = SITE_URL or "https://www.VOTRE-DOMAINE.fr"
note = "" if SITE_URL else "<!-- À COMPLÉTER : renseigner SITE_URL dans _build/build.py puis relancer le build. -->\n"
(ROOT / "sitemap.xml").write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n' + note +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    "".join(f"  <url><loc>{base}/{p}</loc><priority>{pr}</priority></url>\n"
            for p, pr in (("", "1.0"), ("mentions-legales.html", "0.2"), ("confidentialite.html", "0.2"))) +
    "</urlset>\n", encoding="utf-8")
(ROOT / "robots.txt").write_text("User-agent: *\nAllow: /\n\n" +
    (f"Sitemap: {SITE_URL}/sitemap.xml\n" if SITE_URL else "# À COMPLÉTER : Sitemap: https://www.VOTRE-DOMAINE.fr/sitemap.xml\n"), encoding="utf-8")
(ROOT / "site.webmanifest").write_text(json.dumps({
    "name": "AZZO PIZZERIA", "short_name": "AZZO", "lang": "fr", "start_url": "./", "display": "browser",
    "background_color": "#090909", "theme_color": "#090909",
    "icons": [{"src": "assets/apple-touch-icon.png", "sizes": "180x180", "type": "image/png"},
              {"src": "assets/icon-512.png", "sizes": "512x512", "type": "image/png"}]}, ensure_ascii=False, indent=1), encoding="utf-8")

# og:image (1080x567) + icônes
src = HERE / "sources"
dev = Image.open(src / "devanture.jpg").convert("RGB")
dev.crop((0, 300, dev.width, 300 + round(dev.width * 567 / 1080))).resize((1080, 567)).save(ROOT / "assets/og-image.jpg", quality=82, optimize=True, progressive=True)
logo = Image.open(src / "logo.jpg").convert("RGB")
logo.resize((180, 180), Image.LANCZOS).save(ROOT / "assets/apple-touch-icon.png", optimize=True)
# icône 512 : dessinée (pas d'agrandissement du logo basse définition)
from PIL import ImageDraw, ImageFont  # noqa: E402
ic = Image.new("RGB", (512, 512), "#090909"); d = ImageDraw.Draw(ic)
d.ellipse((16, 16, 496, 496), fill="#0b3d27")
try:
    f = ImageFont.truetype("DejaVuSerif.ttf", 150)
except OSError:
    f = ImageFont.load_default()
d.text((256, 236), "AZZO", font=f, fill="#FFF8EE", anchor="mm")
for i, c in enumerate(("#087B42", "#FFF8EE", "#C72C32")):
    d.rectangle((166 + i * 60, 320, 166 + (i + 1) * 60, 330), fill=c)
ic.save(ROOT / "assets/icon-512.png", optimize=True)

print("OK —", len(TOMATE), "tomate,", len(CREME), "crème,", len(BOISSONS), "boissons,", len(DESSERTS), "dessert")
