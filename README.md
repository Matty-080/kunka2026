# Tour de Kunka – pochodový kvíz

Statická webová aplikace (HTML + CSS + JS, bez buildu) pro kvíz se třemi možnostmi (A/B/C) na pochodu. Optimalizováno pro mobil.

## Jak hrát
1. **Správa otázek** – vyber test (záložky se ukážou jen při víc testech). Otázky jsou rozdělené na A / B / C a bonusové (tip čísla). Přidej / uprav / seřaď otázky, vyplň tři možnosti A/B/C, označ správnou a volitelnou zajímavost, která se ukáže po odhalení.
2. **Nová hra** – vyber test, nastav počet účastníků, zadej jména, případně zapni zamíchání otázek.
3. Možnosti A/B/C se při každé nové hře náhodně přeházejí (správná odpověď tak nebývá pořád na stejném místě); v editoru zůstává pořadí, jaké zadáš.
4. Pořadí hráčů se u každé otázky losuje, ale spravedlivě: v rámci celého testu má každý hráč téměř stejný průměr pořadí (nikdo neodpovídá pořád jako první ani jako poslední).
5. U každé otázky zaznamenej odpověď (A/B/C) každého hráče → **Odhalit správnou odpověď** → **Pořadí** → **Další otázka**.

Rozehraná hra i otázky se ukládají do `localStorage` prohlížeče, takže reload stránky nic nesmaže. Během hry se drží displej rozsvícený (Wake Lock API).

## Testy (sady otázek)
- **Verze 2** (jediný test) – odladěné otázky; Taxisův příkop (původní název překážky), vznik hokeje z tenisového klubu, první hokejová sezona 1937/38 a florbalový přestup Jakuba Kunáta, trofej Zlaté přilby, Kašparova svatba a Ješek z Pardubic při obléhání Milána (původ znaku s půlkou koně) a Machoňova pasáž (Dům U Čtyř panáků) původ slova perník humoristický časopis Pardubický perník pivo Silver A od Vojtěchů (podtitul a styl) obchodní dům Prior, pernštejnská truhla, sousoší rudoarmějce, hotel Grand, natáčení Saxany, Franckovka (Karo), bilance se Spartou, baron Kraus a bratranci Veverkové (ruchadlo) a absolventi gymnázia v Dašické ulici, clo za plavení dřeva po Labi (1357), pernštejnský zubr, mozaika na nádraží, Czech Tour 2026, první vítězka Velké pardubické a přesun kostela v Mostě (bonusy). Sem se průběžně přidávají další.
- Výchozí sady jsou v `questions-default.js` (`window.DEFAULT_QUIZZES`). Test, který ve výchozích sadách chybí (např. dřívější Verze 1), se při načtení aplikace z zařízení odstraní. Novou sadu přidáš dalším objektem `{ id, name, description, questions }`.
- **Bonusové otázky (tip čísla)** – otázka s `"type": "number"`, správným číslem `"answer"` a volitelnou jednotkou `"unit"` (např. `{ "text": "…", "type": "number", "answer": 17140, "unit": "diváků", "note": "…" }`). Hráči místo A/B/C zadají číslo, nejblíž dostane 3 body, druhý 2, třetí 1, ostatní nic (u méně než čtyř hráčů se žebříček zkrátí tak, aby poslední neměl nic: u tří hráčů 2–1–0, u dvou 1–0) (při stejné vzdálenosti dostanou stejně, jako by byli na lepším místě). Při zakládání hry jde bonusové otázky vypnout; zapnuté se použijí všechny v náhodném pořadí a rovnoměrně se rozloží mezi základní otázky (první ani poslední otázka není bonusová). V editoru se typ přepíná volbou „Bonus – tip čísla“. Při jednotce `"rok"` se číslo píše bez mezery mezi tisíci (1937, ne 1 937).
- Formát otázky: `{ "text": "…", "options": ["A", "B", "C"], "correct": 0, "note": "…" }` (`correct` je index 0–2).
- Otázky upravené v prohlížeči jsou jen v daném zařízení. Přenos: **Export** (JSON, jen aktuální test) → na mobilu **Import**.
- **Nové otázky se doplní samy.** Při načtení aplikace se do testů v zařízení přidají výchozí otázky, které tam ještě nebyly (porovnává se text otázky), a ukáže se hláška „Přibyly nové otázky“. Otázku, kterou v zařízení smažeš, se znovu nepřidá. Pozor: pokud ve výchozí sadě přepíšu text existující otázky, bude brána jako nová a přibude vedle původní – opravená verze se do telefonu dostane tlačítkem **Výchozí**.
- Tlačítko **Výchozí** vrátí jen vybraný test do výchozího stavu – ostatní testy zůstanou. Takto se do telefonu dostanou i nové otázky přidané do výchozí sady.

## Nasazení na GitHub Pages
1. Nahraj obsah složky do GitHub repozitáře.
2. Settings → Pages → Source: *Deploy from a branch*, branch `main`, složka `/ (root)`.
3. Aplikace poběží na `https://<uzivatel>.github.io/<repozitar>/`.
4. Odkazy na `styles.css`, `questions-default.js` a `app.js` v `index.html` mají na konci `?v=…`. Při každém nasazení tuto hodnotu zvyš, aby si telefon stáhl čerstvé soubory a nezůstal u starých z mezipaměti.

Lokálně stačí otevřít `index.html` v prohlížeči. Náhled v rámečku telefonu (iPhone SE / 15 / Pro Max, Android) nabízí `preview.html` – nejlépe v Chrome.
