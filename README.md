# Layvia Dílna

Provozní appka pro Layvia: objednávky, kontrola fotek, tiskárna (zatím simulace), balení, sklad.
Funguje na počítači (boční menu, víc sloupců) i na mobilu (spodní lišta).

- Data se ukládají v prohlížeči (IndexedDB). Každé zařízení má svoje data → přenos přes Nastavení → záloha JSON.
- Zkratky na PC: `N` nová objednávka, `/` hledat, `1–4` záložky.
- Hosting: GitHub Pages (Settings → Pages → Deploy from branch → main / root).

## Shopify
`worker.js` NEpatří na GitHub Pages – vkládá se do Cloudflare Workeru (most mezi Shopify webhookem a appkou).
Ve Workeru: KV binding `ORDERS`, secrets `APP_KEY` a `WEBHOOK_SECRET`. V Shopify: Settings → Notifications → Webhooks → Order creation → `https://…workers.dev/webhook`.
