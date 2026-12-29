# Pravidlo pro aktualizaci dolozeno.cz

Při zadání aktualizace webu porovnej zveřejněné články, nové redakční podklady DOLOŽENO 2.0 na Disku, veřejné Shorts a nové díly Konspirací pod lupou. Pokud uživatel žádá pouze náhled, zůstaň u náhledu.

## Články a videa

1. Začni aktuálním stavem větve main a místní práce. Existující adresy článků a původní data zveřejnění zachovej. Při změně článku zapiš datum úpravy do `content/article-updates.json`.
2. Na [kanálu Doloženo CZ](https://www.youtube.com/@Dolo-p8g/shorts) ověř ID `UC0pB907lFNJ6GXoiWrf8CgA`. Spusť `node tools/check-shorts.cjs`. Tento výpis zachycuje jen nejnovější položky. Při doplnění starších článků projdi i starší veřejné Shorts. Kontroluj v obou směrech, protože video může vzniknout dříve i později než článek.
3. Ověř stejnou událost, objekt i otázku podle titulku, popisu a rešerše. Příbuzné téma, datum ani podobná slova nestačí. Upoutávky bez článku ponech u příslušného spisu. Nevytvářej prázdné články. Je-li více odpovídajících videí, seřaď je od nejnovějšího.
4. Vycházej z hotového textu nebo podrobné rešerše ve složce tématu, typicky `09_clanek`. U soukromých redakčních verzí respektuj uživatelův souhlas s publikací a podmínku již zveřejněného odpovídajícího Shortu na tomto kanálu. Nezveřejňuj interní poznámky, pracovní odkazy, neveřejné soubory, koncepty bez veřejného videa ani plánované příspěvky. Zachovej zdroje a míru jistoty. Čísla verdiktu nepřidávej bez podkladu.
5. Nový článek vlož do FEED v `index.html` s datem nahrání podkladu na Disk v časovém pásmu Europe/Prague. Přidej téma, titulek, perex, odstavce, obrázek, verdikt a prameny. Ověř bod i zpětný odkaz v `content/map-locations.json` a související Velký spis. Zkontroluj text v archivu, hledání a sitemapě.
6. Zkontroluj autora a dostupnost vložení pomocí YouTube oEmbed. Do `content/article-shorts.json` pod slug článku zapiš pole veřejných položek s hodnotami `id`, `title`, skutečným `publishedAt` v ISO a délkou `duration` v ISO 8601. Ulož oficiální miniaturu jako `img/shorts/ID.jpg` z metadat YouTube, při výpadku vyšší kvality použij hqdefault. Miniatura YouTube patří pouze přehrávači. V archivu, na mapě, v metadatech i v detailu zachovej původní obrázek článku. U nových textů vyhledej odpovídající soubor hero na Disku pomocí filtru obrázků a přiřaď jej k článku. Pokud chybí, nenahrazuj ho miniaturou videa. V detailu zachovej pořadí nadpis, perex, původní obrázek s popiskem, video a text článku. Přehrávač se smí připojit až po kliknutí. Prokazatelně stažená nebo soukromá videa vyřaď a nahraď i jejich případné náhledy v článcích.

## Konspirace pod lupou

Postupuj podle [SERIE.md](SERIE.md). Ověř stejný kanál, veřejnou viditelnost a potvrzenou příslušnost k večerní sérii. U zdroje LEAF platí současně project=dolozeno, slot=evening, series=konspiracy_debunk, platform=youtube a state=confirmed. Bez připojeného rozhraní použij výslovně schválená ID. Neklasifikuj ranní videa podle času nebo délky. Článkový filtr Konspirace je samostatný. Nedávej díly série do článkového seznamu. Zkontroluj `content/serie/videos.json`, redakční úpravy, náhledy, předchozí a další díl i přímé odkazy. Nespouštěj ani neměň publikování na sociálních sítích.

## Kontrola a nasazení

- Náhled sestav přes `npm run build`, ověř `npm test` a při běžícím `npm run dev` také `node tools/series-browser.cjs`. Otestuj skutečné přehrání, mobilní menu a odkazy z detailu.
- Před nasazením spusť `npm run test:publication`, `npm run build:production`, `npm run test:maps`, `npm run test:editorial`, `node --test tools/series.test.cjs` a `npm run test:production`. Do commitu zahrň pouze příslušné zdroje a veřejná média. Vynech reports, dist, pracovní manifesty a přístupové údaje.
- Při požadovaném nasazení ověř aktuální main, použij standardní publikování GitHub Pages bez přepisování historie. Po úspěšném běhu zkontroluj skutečný obsah https://dolozeno.cz/, konkrétní články, vložení videí, mapu, sitemapu a odkazy. Zpráva má odlišit živý web od náhledu a uvést nevyřešená párování a stav automatického přidávání.
