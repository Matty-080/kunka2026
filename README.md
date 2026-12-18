# Tour de Kunka – pochodový kvíz

Statická webová aplikace (HTML + CSS + JS, bez buildu) pro kvíz se třemi možnostmi (A/B/C) na pochodu. Optimalizováno pro mobil.

## Jak hrát
1. **Správa otázek** – nahoře vyber test (záložky Verze 1 / Verze 2), pak přidej / uprav / seřaď otázky, vyplň tři možnosti A/B/C, označ správnou a volitelnou zajímavost, která se ukáže po odhalení.
2. **Nová hra** – vyber test, nastav počet účastníků, zadej jména, případně zapni zamíchání otázek.
3. Možnosti A/B/C se při každé nové hře náhodně přeházejí (správná odpověď tak nebývá pořád na stejném místě); v editoru zůstává pořadí, jaké zadáš.
4. U každé otázky zaznamenej odpověď (A/B/C) každého hráče → **Odhalit správnou odpověď** → **Pořadí** → **Další otázka**.

Rozehraná hra i otázky se ukládají do `localStorage` prohlížeče, takže reload stránky nic nesmaže. Během hry se drží displej rozsvícený (Wake Lock API).

## Testy (sady otázek)
- **Verze 1** – původních 20 otázek.
- **Verze 2** – odladěné otázky; Taxisův příkop (původní název překážky), vznik hokeje z tenisového klubu, první hokejová sezona 1937/38 a florbalový přestup Jakuba Kunáta, trofej Zlaté přilby, Kašparova svatba a Ješek z Pardubic při obléhání Milána (původ znaku s půlkou koně) a Machoňova pasáž (Dům U Čtyř panáků) původ slova perník humoristický časopis Pardubický perník a pivo Silver A od Vojtěchů. Sem se průběžně přidávají další.
- Výchozí sady jsou v `questions-default.js` (`window.DEFAULT_QUIZZES`). Novou sadu přidáš dalším objektem `{ id, name, description, questions }`.
- Formát otázky: `{ "text": "…", "options": ["A", "B", "C"], "correct": 0, "note": "…" }` (`correct` je index 0–2).
- Otázky upravené v prohlížeči jsou jen v daném zařízení. Přenos: **Export** (JSON, jen aktuální test) → na mobilu **Import**.
- **Nové otázky se doplní samy.** Při načtení aplikace se do testů v zařízení přidají výchozí otázky, které tam ještě nebyly (porovnává se text otázky), a ukáže se hláška „Přibyly nové otázky“. Otázku, kterou v zařízení smažeš, se znovu nepřidá. Pozor: pokud ve výchozí sadě přepíšu text existující otázky, bude brána jako nová a přibude vedle původní – opravená verze se do telefonu dostane tlačítkem **Výchozí**.
- Tlačítko **Výchozí** vrátí jen vybraný test do výchozího stavu – ostatní testy zůstanou. Takto se do telefonu dostanou i nové otázky přidané do výchozí sady.

## Nasazení na GitHub Pages
1. Nahraj obsah složky do GitHub repozitáře.
2. Settings → Pages → Source: *Deploy from a branch*, branch `main`, složka `/ (root)`.
3. Aplikace poběží na `https://<uzivatel>.github.io/<repozitar>/`.

Lokálně stačí otevřít `index.html` v prohlížeči. Náhled v rámečku telefonu (iPhone SE / 15 / Pro Max, Android) nabízí `preview.html` – nejlépe v Chrome.
