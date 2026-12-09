# ESKA Winter Patrol

Gra zręcznościowa na imprezy. Laptop jest podłączony do telewizora, gracz wpisuje imię
i numer telefonu (obowiązkowy, 9 cyfr), zaznacza **AKCEPTUJĘ REGULAMIN**, a wynik każdego zjazdu sam zapisuje się w arkuszu Google.
Co 20 sekund zjazd przyspiesza (napis **POZIOM** na ekranie), a jazda przy samej krawędzi stoku
kończy się zderzeniem z drzewami. Stok jest taki sam na każdym ekranie (telewizor, laptop, tablet, telefon) —
ekran tylko go powiększa lub zmniejsza, więc wszyscy grają na tych samych warunkach.
Niczego nie trzeba instalować — wystarczy przeglądarka **Google Chrome**.

Po otwarciu `index.html` pojawia się ekran startowy: **A — gra** albo **B — DOLNY ŚLĄSK QUIZ × RADIO ESKA**.
Na dole jest link do **regulaminu** (`regulamin.html`) — treść od organizatora (Time S.A.), uzupełniona o zasady gry; fragmenty zaznaczone na żółto organizator jeszcze potwierdza.
Regulamin dotyczy **tylko gry** — quiz nie jest częścią konkursu. W grze regulamin otwiera przycisk **📄 PRZECZYTAJ** obok pola
**AKCEPTUJĘ REGULAMIN** (padem: z pola w prawo i `A`) — w okienku nad grą; krzyżak przewija, `A` lub `B` zamyka.

> **Nie trzeba umieć programować.** Przejdź kroki poniżej po kolei i odhaczaj kolejne punkty.
> Pełna wersja z opisem tego, co powinno pojawić się na ekranie po każdym kroku, jest w pliku
> **`INSTRUKCJA.html`** w pobranym folderze (otwórz go dwuklikiem — otworzy się w przeglądarce).
> Numery kroków są w obu miejscach takie same.

## Które kroki i kiedy

| Kiedy | Kroki |
|---|---|
| **Raz, przed pierwszą imprezą** (ok. 15–20 minut) | **1 → 2 → 3 → 4 → 5** |
| **Na każdej imprezie** (przed, w trakcie i po) | **6** |
| **Kiedy chcesz zobaczyć wyniki** (komputer lub telefon) | **7** |
| **Gra ze strony internetowej** zamiast z folderu | [Strona internetowa](#strona-internetowa--gra-bez-kopiowania-folderu) |
| **Tablet przy stoisku** (gra w Chrome) | [Tablet przy stoisku](#tablet-przy-stoisku) |
| **Gra na stronie ESKI** (dopiero po etapie 3) | [Osadzanie](#osadzanie--gra-na-stronie-eski) |

Coś poszło nie tak? Przejdź na dół do [Coś nie działa?](#coś-nie-działa)

---

## Krok 1 — Pobierz grę na laptopa

- [ ] Na tej stronie kliknij zielony przycisk **Code** (nad listą plików) → **Download ZIP**.
- [ ] Rozpakuj pobrany plik `.zip`:
  - **Windows:** prawy przycisk na pliku → **Wyodrębnij wszystkie…** → **Wyodrębnij**.
  - **Mac:** kliknij plik dwa razy — obok pojawi się rozpakowany folder.
- [ ] Przenieś **cały rozpakowany folder** na Pulpit laptopa, na którym będzie gra.

✅ W folderze są pliki `index.html`, `gra.html`, `regulamin.html`, `osadz.html` i `INSTRUKCJA.html` oraz podfoldery `css`, `js`, `fonts`, `img`, `quiz` i `apps-script`.

⚠️ Nie uruchamiaj gry z wnętrza pliku `.zip` i nie kopiuj samego `index.html` — potrzebny jest cały folder.

## Krok 2 — Uruchom grę

- [ ] Otwórz `index.html` w Chrome: prawy przycisk → **Otwórz za pomocą** → **Google Chrome**.
      Pojawi się ekran startowy **WYBIERZ ZABAWĘ**: **A — GRA** i **B — QUIZ**.
- [ ] Kliknij **A — GRA** (albo naciśnij klawisz `A`; padem: krzyżak i `[A]`).
      **B** (klawisz `B`) otwiera quiz o Dolnym Śląsku — **quiz potrzebuje internetu**.
      W grze i quizie przycisk **◀ MENU** (prawy górny róg) wraca do ekranu startowego. Na telefonie w grze go nie ma — tam gra stoi sama, bez przejścia do quizu; zamiast niego jest **◀ WRÓĆ** na stronę, z której gracz przyszedł.
- [ ] Pod pomarańczowym przyciskiem **▶ START ZJAZDU** widać
      `SHEETS: BRAK ADRESU W config.js (ZAPIS LOKALNY)` — **na tym etapie to normalne**, arkusz podłączysz w krokach 3–4.
- [ ] Podłącz telewizor kablem HDMI i ustaw ten sam obraz na laptopie i TV:
  - **Windows:** naciśnij `Win + P` → **Duplikuj**.
  - **Mac:** Ustawienia systemowe → **Monitory** → przy telewizorze wybierz **Odbij lustrzanie**.
- [ ] Kliknij w grze **PEŁNY EKRAN** (prawy górny róg). Jeśli na imprezie będą i gra, i quiz, naciśnij zamiast tego
      `F11` (Mac: `⌃ Ctrl + ⌘ Cmd + F`) — pełny ekran całej przeglądarki nie wyłącza się przy przejściu do menu lub quizu.
- [ ] Pad (opcjonalnie): podłącz go do laptopa i naciśnij na nim dowolny przycisk — dopiero wtedy przeglądarka go „zauważy”.
      W menu gry `[B]` kasuje znak; po zjeździe `[B]` (jak `[A]`) wraca do menu.
- [ ] Kliknij raz w dowolnym miejscu gry, żeby włączyć dźwięk.

Sterowanie: strzałki `←` `→`, skok `Spacja`, przyspieszenie `↓`.

## Krok 3 — Przygotuj arkusz Google (tylko raz)

> Najlepiej, żeby ten krok zrobił **właściciel gry na swoim koncie Google** — wtedy od razu widzi wyniki online (krok 7).
> Jeśli robi to ktoś inny, potem udostępni arkusz właścicielowi (też krok 7).

- [ ] Otwórz w Chrome stronę **https://sheets.new** (zaloguj się na konto Google, jeśli trzeba).
- [ ] Kliknij u góry **„Arkusz bez nazwy”** i wpisz nazwę, np. **Wyniki ESKA Winter Patrol**.
- [ ] Z menu wybierz **Rozszerzenia → Apps Script**. Otworzy się nowa karta z edytorem kodu.
- [ ] Kliknij w okno z kodem, zaznacz wszystko (`Ctrl + A` / `⌘ Cmd + A`) i usuń (`Delete`).
- [ ] Skopiuj kod skryptu — **jednym z dwóch sposobów**:
  - w `INSTRUKCJA.html` kliknij przycisk **📋 Kopiuj kod skryptu**, albo
  - tutaj na GitHubie otwórz plik [`apps-script/Code.gs`](apps-script/Code.gs) i kliknij ikonę kopiowania
    **Copy raw file** (nad kodem, po prawej).
- [ ] Wklej kod do pustego edytora (`Ctrl + V` / `⌘ Cmd + V`) i zapisz (`Ctrl + S` / `⌘ Cmd + S`).
- [ ] Kliknij niebieski przycisk **Wdróż** → **Nowe wdrożenie** → ikona koła zębatego ⚙ → **Aplikacja internetowa**.
- [ ] **Najważniejszy moment** — ustaw dokładnie tak:
  - **Wykonaj jako:** `Ja`
  - **Kto ma dostęp:** `Każdy` ← *musi być „Każdy”, nie „Każdy, kto ma konto Google”*
- [ ] Kliknij **Wdróż**.
- [ ] Jeśli Google poprosi o zgodę: **Autoryzuj dostęp** → wybierz konto → **Zezwól**.
      Przy ostrzeżeniu, że aplikacja nie jest zweryfikowana (to normalne, to Twój własny skrypt):
      **Zaawansowane** → **Przejdź do … (niebezpieczne)** → **Zezwól**.
- [ ] Skopiuj adres z pola **Aplikacja internetowa** i kliknij **Gotowe**.
      Zapisz adres w notatce, żeby go nie zgubić.

✅ Adres zaczyna się od `https://script.google.com/` i kończy na `/exec`.

## Krok 4 — Wpisz adres arkusza do gry

- [ ] W folderze gry otwórz podfolder `js` i otwórz plik `config.js` **w edytorze tekstu**:
  - **Windows:** prawy przycisk → **Otwórz za pomocą** → **Notatnik**.
    ⚠️ Nie klikaj w ten plik dwa razy — Windows spróbuje go „uruchomić”.
  - **Mac:** prawy przycisk → **Otwórz za pomocą** → **TextEdit**.
- [ ] Znajdź linijkę (prawie na samym dole):
  ```
  sheetsUrl: "WKLEJ_TUTAJ_ADRES_KONCZACY_SIE_NA_/exec"
  ```
- [ ] Zaznacz **tylko tekst między cudzysłowami** i wklej w to miejsce swój adres z kroku 3. Ma wyjść tak:
  ```
  sheetsUrl: "https://script.google.com/macros/s/AKfycb…/exec"
  ```
- [ ] Zapisz (`Ctrl + S` / `⌘ Cmd + S`) i zamknij edytor.

⚠️ Nie usuwaj cudzysłowów `"`. Na Macu TextEdit potrafi zamienić je na „ozdobne” `“ ”`, które psują plik —
w razie potrzeby wyłącz to w menu **Edycja → Podstawienia → Inteligentne cudzysłowy**.

## Krok 5 — Sprawdź, czy wyniki się zapisują

- [ ] Wróć do gry i odśwież stronę (`F5` / `⌘ Cmd + R`).
      ✅ Po kilku sekundach pod przyciskiem START: zielona kropka i `SHEETS: POŁĄCZONO ✓`.
- [ ] Wpisz imię **TEST**, numer komórkowy, np. **600 100 200**, zaznacz **AKCEPTUJĘ REGULAMIN** i zagraj do końca (aż stracisz 3 życia).
- [ ] Otwórz arkusz Google.
      ✅ Na dole są zakładki **Wyniki** (wiersz: data i czas, TEST, telefon, wynik, maks. kombo, ID, puste **Sprawdzenie**)
      i **Próby** (wiersz: data i czas, telefon, nr próby, ID próby).
- [ ] Usuń wiersze testowe w obu zakładkach (prawy przycisk na numerze wiersza → **Usuń wiersz**) — będzie tam też próbny zjazd z kroku 2.
      **Nie usuwaj pierwszego wiersza z nagłówkami.**

🎉 **Przygotowanie skończone.** Od teraz każdy zakończony zjazd trafia do arkusza automatycznie.

---

## Krok 6 — Na każdej imprezie

**Przed imprezą**

- [ ] Laptop ma internet (Wi-Fi albo telefon jako hotspot).
- [ ] Gra otwarta w Chrome, obraz na telewizorze, włączony **PEŁNY EKRAN**.
- [ ] Status pod przyciskiem START: `SHEETS: POŁĄCZONO ✓`.
- [ ] *(Przed startem konkursu obowiązkowo, potem opcjonalnie)* Nowa, pusta tabela TOP 5 i nowe próby: w arkuszu kliknij
      prawym przyciskiem zakładkę **Wyniki** → **Zmień nazwę** → np. `Wyniki – testy`; tak samo **Próby** → `Próby – testy`.
      Przy następnym zjeździe skrypt sam założy nowe, puste zakładki. Stare dane zostają w arkuszu pod nowymi nazwami.

**W trakcie imprezy**

- `SHEETS: POŁĄCZONO ✓` — wszystko w porządku.
- `SHEETS: NIEWYSŁANE: 3 (PONOWIĘ AUTOMATYCZNIE)` — brak internetu. Wyniki czekają bezpiecznie na laptopie
  i wyślą się same, gdy wróci internet. **Nic nie musisz robić.**
  Jeśli licznik rośnie dłużej niż 5 minut, a internet działa — zobacz [Coś nie działa?](#coś-nie-działa)
- **Nie czyść** danych przeglądarki, **nie używaj** trybu incognito i **nie przenoś** folderu gry —
  tam są niewysłane wyniki i kopia zapasowa.
- **Kopia zapasowa:** naciśnij w grze `Ctrl + Shift + E` (na Macu też `⌘ Cmd + Shift + E`) —
  w folderze Pobrane pojawi się plik `eska_winter_patrol_wyniki_DATA.csv`.
  Skrót jest celowo ukryty: w pliku są numery telefonów, więc nie zdradzaj go graczom.
- **Limit prób: 5 na numer telefonu.** Na starcie gra pokazuje `PRÓBA 2 Z 5`, a szósty start z tym numerem kończy się
  napisem `TEN NUMER WYKORZYSTAŁ JUŻ 5 Z 5 PRÓB`. Próby liczy arkusz (zakładka **Próby**, wiersz = próba).
  Dodatkowe próby dla gracza: usuń jego wiersze w zakładce **Próby**. Bez internetu gra liczy próby na urządzeniu;
  wynik ponad limit dostaje w kolumnie **Sprawdzenie** napis `PONAD LIMIT` i nie wchodzi do TOP 5.
- **Ukrycie wyniku w TOP 5:** wpisz cokolwiek (np. `UKRYTY`) w kolumnie **Sprawdzenie** przy tym wyniku.
- W zakładkach **Wyniki** (A–G) i **Próby** (A–E) nie wstawiaj, nie przesuwaj i nie usuwaj kolumn.
  Usuwanie pojedynczych wierszy jest w porządku. Własne obliczenia rób w osobnej zakładce.

**Po imprezie — usuń dane graczy z laptopa**

- [ ] Sprawdź, że status pokazuje `SHEETS: POŁĄCZONO ✓` i że wyniki są w arkuszu.
      Jeśli na tym laptopie grano i z folderu, i ze strony, sprawdź status w obu — każda ma osobną kolejkę.
- [ ] Usuń pliki `eska_winter_patrol_wyniki_….csv` z folderu Pobrane (i z Kosza).
- [ ] W Chrome naciśnij `Ctrl + Shift + Delete` (Mac: `⌘ Cmd + Shift + Delete`) → zakres **Od początku** →
      zaznacz tylko **Pliki cookie i inne dane witryn** → **Usuń dane**.
      (To wyloguje Cię też z innych stron na tym laptopie. W arkuszu Google nic się nie zmienia.)

---

## Krok 7 — Wyniki online (komputer i telefon)

Nowy wiersz pojawia się w arkuszu kilka sekund po zakończeniu zjazdu — wyniki można oglądać na żywo z dowolnego miejsca.

- **Komputer:** wejdź na **https://sheets.google.com**, zaloguj się kontem, na którym jest arkusz →
  **Wyniki ESKA Winter Patrol** → zakładka **Wyniki**.
- **Telefon:** zainstaluj aplikację **Arkusze Google** (Google Play / App Store), zaloguj się tym samym kontem i otwórz arkusz.
- **Udostępnienie innej osobie** (np. właścicielowi gry): w arkuszu **Udostępnij** (prawy górny róg) →
  adres e-mail tej osoby → **Przeglądający** (tylko podgląd) albo **Edytujący** → **Wyślij**.

⚠️ W arkuszu są numery telefonów graczy. Udostępniaj go **tylko konkretnym osobom po adresie e-mail**.
Zostaw **Dostęp ogólny: Ograniczony** — nigdy nie zmieniaj na „Każdy, kto ma link”.
Ustawienie „Kto ma dostęp: Każdy” z kroku 3 dotyczy tylko skryptu (umie dopisać wiersz i podać TOP 5 bez telefonów) —
sam arkusz zostaje prywatny.

---

## Strona internetowa — gra bez kopiowania folderu

Ta sama gra (z ekranem startowym, quizem i regulaminem) jest stroną internetową:
`https://wojciechtusz.github.io/eska-winter-patrol-2027-game/`.
**Nie podawaj go ESCE przed uruchomieniem etapu 3.**

- [ ] **Laptop i telewizor:** podłącz telewizor jak w kroku 2, otwórz adres w Chrome → **A — GRA** → **PEŁNY EKRAN**
      (albo `F11` / `⌃ Ctrl + ⌘ Cmd + F`, jeśli będzie też quiz).
- [ ] Sprawdź status pod **▶ START ZJAZDU**: `SHEETS: POŁĄCZONO ✓` — wyniki ze strony trafiają do arkusza.
      ⚠️ Jeśli widać `SHEETS: BRAK ADRESU W config.js (ZAPIS LOKALNY)`, na imprezie z konkursem używaj folderu z wpisanym adresem (kroki 1–5).

**Folder zostaje jako zapas** (działa bez internetu). Folder i strona mają **osobne** kolejki wyników czekających
na wysłanie: zanim przejdziesz z folderu na stronę, otwórz grę z folderu i sprawdź `SHEETS: POŁĄCZONO ✓`.

Wymiana folderu na nowszą wersję:

- [ ] Status pokazuje `SHEETS: POŁĄCZONO ✓` (nic nie czeka na wysłanie); zrób kopię wyników `Ctrl + Shift + E` (krok 6).
- [ ] Pobierz i rozpakuj nową wersję (krok 1), usuń stary folder. Adres arkusza jest już w nowej wersji.

✅ Nowa wersja pokazuje `SHEETS: POŁĄCZONO ✓`.

## Tablet przy stoisku

Na tablecie z Androidem gra działa w **Chrome**, ze strony
`https://wojciechtusz.github.io/eska-winter-patrol-2027-game/` — niczego nie trzeba instalować.
Nowa wersja gry pojawia się na stronie sama.

- [ ] Połącz tablet z Wi-Fi, otwórz w Chrome adres strony → **A — GRA**.
      Skrót na ekranie tabletu: **⋮ → Dodaj do ekranu głównego → Dodaj**.
- [ ] Pad: **Ustawienia → Połączone urządzenia → Sparuj nowe urządzenie** (pad w trybie parowania) albo kabel przez przejściówkę USB‑C.
      W grze naciśnij dowolny przycisk na padzie — przyciski dotykowe znikną.
- [ ] **PEŁNY EKRAN** i status pod **▶ START ZJAZDU**: `SHEETS: POŁĄCZONO ✓`.
      Bez Wi-Fi otwarta gra działa dalej, a wyniki czekają (`SHEETS: NIEWYSŁANE: …`) i wyślą się same.
      Bez internetu nie odświeżaj strony i nie zamykaj karty.
- [ ] **Przypnij Chrome:** w Ustawieniach wyszukaj **przypinanie** i włącz **Przypinanie aplikacji**; potem
      **Ostatnie aplikacje** → ikona Chrome nad oknem → **Przypnij**. Odpinanie: przytrzymaj **Wstecz** i **Ostatnie aplikacje**.
- [ ] Ekran: gra sama nie pozwala mu zgasnąć, dopóki jest na wierzchu. Na wszelki wypadek **Ustawienia → Wyświetlacz →
      Wygaszanie ekranu** (albo **Limit czasu wygaszenia ekranu**) → najdłuższy czas.

⚠️ **Nie czyść danych Chrome** i nie graj w karcie incognito, dopóki status pokazuje `SHEETS: NIEWYSŁANE: …` —
tam czekają wyniki, które jeszcze nie trafiły do arkusza. Po imprezie, przy `SHEETS: POŁĄCZONO ✓`,
usuń dane graczy z tabletu jak z laptopa (krok 6): w Chrome **⋮ → Usuń dane przeglądania**.

## Osadzanie — gra na stronie ESKI

Kod do wstawienia gry w ramce, przycisk **KOPIUJ KOD** i podgląd są w `osadz.html` (w folderze gry i pod adresem
`https://wojciechtusz.github.io/eska-winter-patrol-2027-game/osadz.html`).

- **Na komputerze** gra działa w ramce: karta z zasadami i **ZAGRAJ ▶**, potem zwykłe menu. Z arkuszem łączy się dopiero po **ZAGRAJ ▶**.
- **Na telefonie** **ZAGRAJ ▶** otwiera grę w nowej karcie, na całym ekranie. Przycisk **◀ WRÓĆ** (prawy górny róg) zamyka tę kartę i gracz wraca na stronę ESKI.
- W ramce nie ma **◀ MENU** — quiz dostanie własny kod w etapie 4.
- **Podgląd** w `osadz.html` to prawdziwa gra: ukończony zjazd trafia do arkusza i do TOP 5.
  Do sprawdzenia wystarczy karta i menu — nie kończ zjazdu (albo usuń potem ten wiersz w arkuszu).

⚠️ Kod i adres strony trafiają do ESKI dopiero po uruchomieniu etapu 3.

## Coś nie działa?

| Co widzisz | Co zrobić |
|---|---|
| `SHEETS: BRAK ADRESU W config.js (ZAPIS LOKALNY)` | Adres nie jest wpisany — zrób **krok 4**. Do tego czasu wyniki zapisują się tylko na laptopie. |
| `SHEETS: BŁĘDNY ADRES W config.js` | Wklejony adres to nie adres skryptu (często to adres samego arkusza). Potrzebny jest adres z **kroku 3**: od `https://script.google.com/`, na końcu `/exec`. |
| `SHEETS: BŁĄD W PLIKU config.js` | Plik jest uszkodzony — zwykle zniknął cudzysłów albo pojawiły się „ozdobne” `“ ”`. Popraw linijkę jak w **kroku 4**. Gra działa dalej, wyniki czekają na laptopie. |
| `SHEETS: NIEWYSŁANE: …` | Brak internetu — sprawdź Wi-Fi. Wyniki wyślą się same. Jeśli internet działa, a licznik rośnie ponad 5 minut — patrz wiersz niżej. |
| `SHEETS: ŁĄCZENIE...` (ponad minutę) albo `SHEETS: BRAK POŁĄCZENIA` | Wklej adres z `config.js` do paska adresu Chrome i naciśnij Enter. Powinien pokazać się krótki tekst w nawiasach, np. `[]`. Jeśli widać logowanie Google albo błąd dostępu — w kroku 3 nie ustawiono **Kto ma dostęp: Każdy**. Popraw w **Wdróż → Zarządzaj wdrożeniami → Edytuj**. |
| Pusty ekran, brak klawiatury ekranowej | Skopiuj **cały** folder (z `css` i `js`) i nie otwieraj gry z wnętrza `.zip`. Na telefonie i tablecie bez pada klawiatury ekranowej nie ma celowo: wpisuje się klawiaturą telefonu, a w trakcie zjazdu są przyciski ◀ ▶ ▼ SKOK (znikają po podłączeniu pada). |
| Pad nie reaguje | Naciśnij dowolny przycisk na padzie przy otwartej grze. Nie pomaga? Podłącz ponownie i odśwież (`F5` / `⌘ Cmd + R`). |
| `PODAJ NUMER TELEFONU` albo `PODAJ NUMER TELEFONU (9 CYFR)` | Numer jest obowiązkowy i musi mieć 9 cyfr, np. **600 100 200** (można dopisać +48). Gra nie sprawdza, czy numer jest prawdziwy — kto poda zły, z tym nikt się nie skontaktuje. |
| `TEN NUMER WYKORZYSTAŁ JUŻ 5 Z 5 PRÓB` | Numer zagrał już 5 razy (regulamin). Dodatkowe próby: usuń wiersze tego numeru w zakładce **Próby**. |
| Po każdym starcie w **Wyniki** pojawia się `GRACZ` z wynikiem 0, nie ma zakładki **Próby** | W arkuszu działa stary skrypt — wklej nowy kod `Code.gs` i zrób **Nowa wersja** wdrożenia (patrz „Dla programistów”). Wiersze `GRACZ` z zerem usuń. |
| `ZAAKCEPTUJ REGULAMIN, ABY ZAGRAĆ` | Gracz zaznacza pole **AKCEPTUJĘ REGULAMIN** (kliknięciem lub dotykiem). Na padzie: strzałką w górę nad klawiaturę do pola i `A`. Obok jest **📄 PRZECZYTAJ** — otwiera regulamin w okienku. Pole czyści się po każdym zjeździe. |

Więcej przypadków jest w `INSTRUKCJA.html` (sekcja „Coś nie działa?”).

---

## Dla programistów

Pliki stron: `index.html` — ekran startowy (A — gra, B — quiz), `gra.html` — gra, `quiz/index.html` — quiz
(jeden plik, na razie w takiej postaci, w jakiej przyszedł; wygląd z Tailwind CDN, więc potrzebuje internetu),
`regulamin.html` — regulamin od organizatora z zasadami gry, bez quizu (żółte fragmenty do potwierdzenia); w grze otwiera się w okienku (`js/rules-viewer.js`). Tekst źródłowy: `static-files-info/quiz-regulamin-od-huberta.txt`.

Gra działa bez serwera i bez budowania — `gra.html` otwierany prosto z dysku (`file://`),
dlatego skrypty to zwykłe `<script src>` (nie moduły ES), ładowane w tej kolejności:

| Plik | Co robi |
|------|---------|
| `js/config.js` | `window.GAME_CONFIG.sheetsUrl` — adres Apps Script (jedyny plik edytowany przez obsługę) |
| `js/audio.js` | dźwięki (Web Audio API) |
| `js/ui.js` | toast, tabela TOP 5, linia statusu Sheets |
| `js/scores.js` | wyniki: kopia lokalna, kolejka wysyłki z ponawianiem, TOP 5, eksport CSV |
| `js/keyboard.js` | klawiatura ekranowa i pola imię/telefon |
| `js/rules.js` | zasady gry: poziomy, rozmieszczanie przeszkód, skoki |
| `js/game.js` | stan gry, logika zjazdu, start i koniec gry |
| `js/render.js` | rysowanie na canvas |
| `js/pad.js` | jeden odczyt pada (Gamepad API); ekran dotykowy bez pada → przyciski dotykowe i klawiatura telefonu |
| `js/input.js` | pad, klawiatura (w tym Ctrl+Shift+E), dotyk |
| `js/main.js` | pętla gry i start |
| `css/style.css` | wygląd |
| `css/fonts.css`, `fonts/` | czcionki wbudowane w grę (Press Start 2P, VT323, Inter; licencja OFL w `fonts/OFL-*.txt`) — gra wygląda tak samo bez internetu |
| `apps-script/Code.gs` | skrypt w arkuszu: `doPost {action:'start'}` liczy próby numeru (zakładka „Próby”, limit `LIMIT_PROB` = 5), `doPost` z wynikiem zapisuje go (bez duplikatów po ID, z kolumną „Sprawdzenie”), `doGet` zwraca TOP 5 bez telefonów i bez wyników z czymś w „Sprawdzenie” |

Zapis wyników: `recordGameResult()` dopisuje wynik do kopii (`retro_snowboard_players_registry_pl`)
i kolejki (`retro_snowboard_outbox_pl`) w `localStorage`. `flushOutbox()` wysyła kolejkę
(`POST` z `text/plain`, bez preflight CORS) i usuwa wpis dopiero po odpowiedzi `{"status":"ok"}`.
Ponawianie: przy końcu gry, przy starcie, po zdarzeniu `online` i co 60 s.

Limit prób: przed zjazdem `beginTry()` wysyła `{"action":"start", phone, tryId}`; arkusz odpowiada
`{"status":"ok","used":N,"limit":5}` albo `{"status":"limit",…}`. Bez odpowiedzi (8 s) gra liczy próby lokalnie
(`retro_snowboard_tries_pl`). Wynik niesie `tryId`; wynik bez próby zapisanej przy starcie (zjazd bez internetu, stara
wersja gry, wynik wysłany z pominięciem gry) zapisuje próbę przy wyniku, a ponad limit dostaje `PONAD LIMIT`.
Wynik bez 9-cyfrowego numeru dostaje `BEZ NUMERU`. Odpowiedź `{"status":"ok"}` bez `used` oznacza stary skrypt —
gra przestaje wtedy pytać o próby do końca sesji. **Kolejność wdrożenia: najpierw `Code.gs`, potem gra**
(nowy skrypt działa ze starą grą; nowa gra przy starym skrypcie dopisuje przy starcie pusty wiersz `GRACZ`).

Po zmianie `apps-script/Code.gs` wklej nowy kod do edytora Apps Script i zaktualizuj istniejące wdrożenie
(**Wdróż → Zarządzaj wdrożeniami → Edytuj → Wersja: Nowa wersja**), a nie „Nowe wdrożenie” — adres `/exec` zostaje ten sam.
Kod jest też osadzony w `INSTRUKCJA.html` (test `guide embeds the current Code.gs` pilnuje, żeby był aktualny).

### Strona: które pliki są publiczne

`tools/public-files.js` wylicza pliki, które trafiają na stronę
(`index.html`, `gra.html`, `regulamin.html`, `osadz.html`, `css/`, `js/`, `fonts/`, `quiz/`).
`node tools/build-site.js <folder>` czyści folder i kopiuje do niego tylko te pliki.
Po każdej zmianie w `main` robi to `.github/workflows/pages.yml` i publikuje wynik na GitHub Pages:
`https://wojciechtusz.github.io/eska-winter-patrol-2027-game/`.
Testy `tests/public-*.test.js` pilnują, żeby w repozytorium nie było kluczy, plików CSV,
prawdziwych numerów telefonów ani pełnego adresu arkusza poza `js/config.js`.

### Testy (Node 22, bez zależności)

```bash
node --test "tests/*.test.js"
```

### Udawany arkusz do testów w przeglądarce

```bash
node tests/fake-sheet-server.js 8787
```

Potem w `js/config.js` ustaw tymczasowo `sheetsUrl: "http://localhost:8787/exec"`.
`GET http://localhost:8787/rows` pokazuje zapisane wiersze. Przed commitem przywróć adres w `config.js`.

Plan i projekt zmian: `docs/superpowers/`.
