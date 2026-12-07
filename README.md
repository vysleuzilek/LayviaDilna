# Layvia Dílna 2.0

Provozní appka pro květináče Layvia. Běží na GitHub Pages (https://vysleuzilek.github.io/LayviaDilna/).

- **Objednávky** – chodí ze Shopify přes Cloudflare most (worker se nemění), u každé položky seznam dílů k tisku.
- **Tisk** – fronta všech dílů seskupená podle barvy, „+1 vytištěno“.
- **Knihovna** – produkt → varianta → díly s nastavením tisku.
- **Test** – každý model odškrtnout po zkušebním tisku, zapsat skutečný čas a gramy.
- **Otevřít v Bambu** – odkaz `bambustudio://open?file=…/modely/3mf/<díl>.3mf`.
- **Zápichy** – STL s nápisem se generuje přímo v prohlížeči (lib/zapich.js + font Inter).

## Struktura
- `modely/manifest.json` – párování Shopify produkt + varianta → díly (barva = poslední část varianty)
- `modely/3mf/*.3mf` – modely k tisku (název = soubor z manifestu, jen .3mf místo .stl)
- `modely/Inter-ExtraBold.otf` – font pro zápichy
- `lib/` – opentype.js, earcut (knihovny pro generátor zápichů)

Nový model = přidat .3mf do `modely/3mf/` a záznam do `manifest.json`. Kód se měnit nemusí.
