# Konspirace pod lupou

[Náhled](http://127.0.0.1:4182/#konspirace-pod-lupou) · [Pilot](http://127.0.0.1:4182/#konspirace-pod-lupou/soAP8hAQFeI) · [Doloženo CZ na YouTube](https://www.youtube.com/@Dolo-p8g)

## Odkud se berou díly

Při redakční aktualizaci použijte pro projekt `dolozeno` výpis LEAF Social Manager `list_scheduled_posts`. Ověřte současně `platform=youtube`, `slot=evening`, `series=konspiracy_debunk` a `state=confirmed`. Porovnejte `post_id` s veřejnými Shorts kanálu Doloženo CZ a ověřte možnost přehrávání přes oEmbed. Do repozitáře patří pouze veřejné údaje o dílu a jeho náhledy.

Příkaz `node tools/series-source.cjs` čte [veřejný kanálový feed](https://www.youtube.com/feeds/videos.xml?channel_id=UC0pB907lFNJ6GXoiWrf8CgA) a porovnává ID a skutečný čas zveřejnění Shorts s uloženým výběrem. Ve feedu jsou i ranní videa. Samotná přítomnost ve feedu, čas, délka ani název neopravňují k zařazení. Starší díl může z krátkého feedu vypadnout, aniž by byl smazán.

**Automatické přidávání zatím neběží.** Samostatný veřejný playlist série nebyl na kanálu dostupný. Zdrojový kód webu nemá přístup k potvrzením LEAF. Publikační workflow se nezměnilo.

## Připojení zdroje

Pro automatické přidávání potřebuje sestavovací proces proměnnou `DOLOZENO_SERIES_URL` s adresou HTTPS rozhraní pouze pro čtení. Pokud vyžaduje ověření, sestavovací proces použije tajnou proměnnou `DOLOZENO_SERIES_TOKEN` jako Bearer token. Obě proměnné patří jen na server. Adaptér očekává pole JSON s potvrzením publikace i aktuální viditelností na YouTube. Podobu vstupu ilustruje následující příklad, nejde o výpis z LEAF.

```json
[{
  "project": "dolozeno",
  "slot": "evening",
  "series": "konspiracy_debunk",
  "platform": "youtube",
  "state": "confirmed",
  "channelId": "UC0pB907lFNJ6GXoiWrf8CgA",
  "id": "soAP8hAQFeI",
  "visibility": "public",
  "publishedAt": "2026-12-29T17:31:24Z",
  "seconds": 77,
  "title": "Kam zmizely hvězdy?",
  "description": "Jak čas expozice mění snímek Země a hvězd?"
}]
```

Zdroj musí posílat skutečné datum a délku, potvrzenou veřejnou dostupnost a také změny viditelnosti. Hodnoty `private`, `unlisted`, `deleted` a `removed` vyřadí dříve uložené video. Samotné vynechání položky ve výpisu její smazání nedokazuje. Pokud se místo takového rozhraní vytvoří veřejný playlist pouze pro tuto sérii, bude třeba připojit jeho ID a ověření metadat videí.

Při nastavené adrese spustí sestavení obnovu před vykreslením. Při výpadku zůstane poslední platný seznam v `content/serie/videos.json`. Na dočasném GitHub runneru je výchozím stavem verze v repozitáři. Pro uchování posledního úspěšného stažení mezi běhy je před aktivací potřeba zajistit trvalou cache složky `content/serie` nebo ji spravovat na zdrojovém serveru.

## Redakční nastavení a kontrola

V `content/serie/editorial.json` lze u ID upravit `title`, `description` a vodorovnou polohu výřezu `position` od 0 do 100. Střed je 50. V prohlížeči se načtou jen místní miniatury a veřejné údaje. Vložený přehrávač se připojí po kliknutí. Pohyb nad obsahem YouTube ovládá YouTube. K přepínání slouží prostor vedle přehrávače, popis, tlačítka a šipky mimo iframe.

```powershell
npm.cmd run build
npm.cmd run dev
```

V druhém terminálu při spuštěném náhledu spusťte `node --test tools/series.test.cjs` a `node tools/series-browser.cjs`. Druhý test používá Playwright s Chromium a WebKitem. Dodatečné díly a simulovaný přehrávač existují jen uvnitř testovacího prohlížeče.
