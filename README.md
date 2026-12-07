# ESKA Winter Patrol

Gra zręcznościowa na imprezy. Laptop jest podłączony do telewizora, gracz wpisuje imię
i numer komórki (obowiązkowy, polski numer komórkowy), zaznacza **AKCEPTUJĘ REGULAMIN**, a wynik każdego zjazdu sam zapisuje się w arkuszu Google.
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
| **Tablet z aplikacją** (instalacja i aktualizacja) | [Tablet z aplikacją](#tablet-z-aplikacją) |
| **Gra na stronie ESKI** (dopiero po etapie 3) | [Osadzanie](#osadzanie--gra-na-stronie-eski) |

Coś poszło nie tak? Przejdź na dół do [Coś nie działa?](#coś-nie-działa)

---

## Krok 1 — Pobierz grę na laptopa

- [ ] Na tej stronie kliknij zielony przycisk **Code** (nad listą plików) → **Download ZIP**.
- [ ] Rozpakuj pobrany plik `.zip`:
  - **Windows:** prawy przycisk na pliku → **Wyodrębnij wszystkie…** → **Wyodrębnij**.
  - **Mac:** kliknij plik dwa razy — obok pojawi się rozpakowany folder.
- [ ] Przenieś **cały rozpakowany folder** na Pulpit laptopa, na którym będzie gra.

✅ W folderze są pliki `index.html`, `gra.html`, `regulamin.html`, `osadz.html` i `INSTRUKCJA.html` oraz podfoldery `css`, `js`, `fonts`, `quiz` i `apps-script`.

⚠️ Nie uruchamiaj gry z wnętrza pliku `.zip` i nie kopiuj samego `index.html` — potrzebny jest cały folder.

## Krok 2 — Uruchom grę

- [ ] Otwórz `index.html` w Chrome: prawy przycisk → **Otwórz za pomocą** → **Google Chrome**.
      Pojawi się ekran startowy **WYBIERZ ZABAWĘ**: **A — GRA** i **B — QUIZ**.
- [ ] Kliknij **A — GRA** (albo naciśnij klawisz `A`; padem: krzyżak i `[A]`).
      **B** (klawisz `B`) otwiera quiz o Dolnym Śląsku — **quiz potrzebuje internetu**.
      W grze i quizie przycisk **◀ MENU** (prawy górny róg) wraca do ekranu startowego.
- [ ] Pod pomarańczowym przyciskiem **▶ START ZJAZDU** widać
      `SHEETS: BRAK ADRESU W config.js (ZAPIS LOKALNY)` — **na tym etapie to normalne**, arkusz podłączysz w krokach 3–4.
- [ ] Podłącz telewizor kablem HDMI i ustaw ten sam obraz na laptopie i TV:
  - **Windows:** naciśnij `Win + P` → **Duplikuj**.
  - **Mac:** Ustawienia systemowe → **Monitory** → przy telewizorze wybierz **Odbij lustrzanie**.
- [ ] Kliknij w grze **PEŁNY EKRAN** (prawy górny róg). Jeśli na imprezie będą i gra, i quiz, naciśnij zamiast tego
      `F11` (Mac: `⌃ Ctrl + ⌘ Cmd + F`) — pełny ekran całej przeglądarki nie wyłącza się przy przejściu do menu lub quizu.
- [ ] Pad (opcjonalnie): podłącz go do laptopa i naciśnij na nim dowolny przycisk — dopiero wtedy przeglądarka go „zauważy”.
      W menu gry `[B]` kasuje znak, a przy pustym imieniu i numerze wraca do ekranu startowego; po zjeździe `[B]` (jak `[A]`) wraca do menu.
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
      ✅ Na dole jest zakładka **Wyniki**, a w niej wiersz: data i czas, TEST, telefon, wynik, maks. kombo, ID.
- [ ] Usuń wiersze testowe (prawy przycisk na numerze wiersza → **Usuń wiersz**) — będzie tam też próbny zjazd z kroku 2.
      **Nie usuwaj pierwszego wiersza z nagłówkami.**

🎉 **Przygotowanie skończone.** Od teraz każdy zakończony zjazd trafia do arkusza automatycznie.

---

## Krok 6 — Na każdej imprezie

**Przed imprezą**

- [ ] Laptop ma internet (Wi-Fi albo telefon jako hotspot).
- [ ] Gra otwarta w Chrome, obraz na telewizorze, włączony **PEŁNY EKRAN**.
- [ ] Status pod przyciskiem START: `SHEETS: POŁĄCZONO ✓`.
- [ ] *(Opcjonalnie)* Nowa, pusta tabela TOP 5: w arkuszu kliknij prawym przyciskiem zakładkę **Wyniki** →
      **Zmień nazwę** → np. `Wyniki – impreza 1`. Po następnym zjeździe skrypt sam założy nową zakładkę „Wyniki”.
      Stare wyniki zostają w arkuszu pod nową nazwą.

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
- W zakładce **Wyniki** nie wstawiaj, nie przesuwaj i nie usuwaj kolumn A–F.
  Usuwanie pojedynczych wierszy jest w porządku. Własne obliczenia rób w osobnej zakładce.

**Po imprezie — usuń dane graczy z laptopa**

- [ ] Sprawdź, że status pokazuje `SHEETS: POŁĄCZONO ✓` i że wyniki są w arkuszu.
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
`https://wojciechtusz.github.io/eska-gra-hubert/`. Adres zacznie działać, gdy strona zostanie włączona.
**Nie podawaj go ESCE przed uruchomieniem etapu 3.**

- [ ] **Laptop i telewizor:** podłącz telewizor jak w kroku 2, otwórz adres w Chrome → **A — GRA** → **PEŁNY EKRAN**
      (albo `F11` / `⌃ Ctrl + ⌘ Cmd + F`, jeśli będzie też quiz).
- [ ] Sprawdź status pod **▶ START ZJAZDU**: `SHEETS: POŁĄCZONO ✓` — wyniki ze strony trafiają do arkusza.
      ⚠️ Jeśli widać `SHEETS: BRAK ADRESU W config.js (ZAPIS LOKALNY)`, na imprezie z konkursem używaj folderu z wpisanym adresem (kroki 1–5).

**Folder zostaje jako zapas** (działa bez internetu). Gdy wymieniasz go na nowszą wersję, zachowaj adres arkusza:

- [ ] Status pokazuje `SHEETS: POŁĄCZONO ✓` (nic nie czeka na wysłanie); zrób kopię wyników `Ctrl + Shift + E` (krok 6).
- [ ] Skopiuj `js/config.js` ze starego folderu na Pulpit.
- [ ] Pobierz i rozpakuj nową wersję (krok 1), usuń stary folder.
- [ ] Wklej `config.js` z Pulpitu do folderu `js` nowej wersji i zgódź się zastąpić plik.

✅ Nowa wersja znów pokazuje `SHEETS: POŁĄCZONO ✓`. Bez tego ma pusty adres i zapisuje wyniki tylko na laptopie.

## Tablet z aplikacją

Aplikacja **ESKA Winter Patrol** na tablet z Androidem ma grę w środku — działa też bez internetu, a wyniki wysyła,
gdy internet wróci. Pliki: `eska-winter-patrol-<wersja>.apk`, np. `eska-winter-patrol-1.0.0.apk`.

**Pierwsza instalacja**

- [ ] Na tablecie w Chrome otwórz `https://github.com/wojciechtusz/eska-gra-hubert/releases` i przy najnowszej wersji
      dotknij pliku `eska-winter-patrol-….apk`.
- [ ] **Otwórz** pobrany plik (albo **Pliki → Pobrane**). Na pytanie o zgodę: **Ustawienia** → **Zezwalaj z tego źródła** → wróć → **Zainstaluj**.
      Ostrzeżenie Play Protect: **Więcej szczegółów → Zainstaluj mimo to**.
- [ ] Otwórz aplikację. ✅ Ekran startowy z kafelkiem gry i wersją w prawym dolnym rogu (np. **v1.0.0**); quiz dojdzie w etapie 4.
- [ ] Pad: **Ustawienia → Połączone urządzenia → Sparuj nowe urządzenie** (pad w trybie parowania) albo kabel przez przejściówkę USB‑C.
      W aplikacji naciśnij dowolny przycisk na padzie.
- [ ] Status pod **▶ START ZJAZDU**: `SHEETS: POŁĄCZONO ✓`. ⚠️ `BRAK ADRESU W config.js` = ta wersja nie ma adresu arkusza
      i zapisuje wyniki tylko na tablecie — daj znać osobie, która przygotowuje aplikację.
- [ ] **Przypnij aplikację:** w Ustawieniach wyszukaj **przypinanie** i włącz **Przypinanie aplikacji**; potem
      **Ostatnie aplikacje** → ikona aplikacji nad oknem → **Przypnij**. Odpinanie: przytrzymaj **Wstecz** i **Ostatnie aplikacje**.

**Aktualizacja do nowej wersji**

- [ ] Otwórz grę na tablecie. Dopóki status pokazuje `SHEETS: NIEWYSŁANE: … (PONOWIĘ AUTOMATYCZNIE)`, nie aktualizuj —
      połącz tablet z internetem i poczekaj na `SHEETS: POŁĄCZONO ✓`.
- [ ] Pobierz nowy `eska-winter-patrol-….apk` jak wyżej, otwórz go → **Zainstaluj** (aktualizacja).

⚠️ **Nie odinstalowuj starej wersji** przed instalacją nowej — odinstalowanie kasuje z tabletu niewysłane wyniki
i kopię zapasową. Nowa wersja instaluje się na starej.

## Osadzanie — gra na stronie ESKI

Kod do wstawienia gry w ramce, przycisk **KOPIUJ KOD** i podgląd są w `osadz.html` (w folderze gry i pod adresem
`https://wojciechtusz.github.io/eska-gra-hubert/osadz.html`).

- **Na komputerze** gra działa w ramce: karta z zasadami i **ZAGRAJ ▶**, potem zwykłe menu. Z arkuszem łączy się dopiero po **ZAGRAJ ▶**.
- **Na telefonie** **ZAGRAJ ▶** otwiera grę w nowej karcie, na całym ekranie.
- W ramce nie ma **◀ MENU** — quiz dostanie własny kod w etapie 4.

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
| `PODAJ NUMER TELEFONU` albo `PODAJ POLSKI NUMER KOMÓRKOWY (9 CYFR)` | Numer jest obowiązkowy: polska komórka, 9 cyfr, np. **600 100 200** (można dopisać +48). Stacjonarne i zagraniczne nie przejdą. |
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
| `js/app.js` | czy strona działa w aplikacji na tablet (wersja z nazwy przeglądarki); w aplikacji ekran startowy pokazuje wersję i tylko kafelek gry |
| `js/pad.js` | jeden odczyt pada: z przeglądarki (Gamepad API) albo z aplikacji na tablet (`window.nativePad`); ekran dotykowy bez pada → przyciski dotykowe i klawiatura telefonu |
| `js/input.js` | pad, klawiatura (w tym Ctrl+Shift+E), dotyk |
| `js/main.js` | pętla gry i start |
| `css/style.css` | wygląd |
| `css/fonts.css`, `fonts/` | czcionki wbudowane w grę (Press Start 2P, VT323, Inter; licencja OFL w `fonts/OFL-*.txt`) — gra wygląda tak samo bez internetu |
| `apps-script/Code.gs` | skrypt w arkuszu: `doPost` zapisuje wynik (bez duplikatów po ID), `doGet` zwraca TOP 5 bez telefonów |

Zapis wyników: `recordGameResult()` dopisuje wynik do kopii (`retro_snowboard_players_registry_pl`)
i kolejki (`retro_snowboard_outbox_pl`) w `localStorage`. `flushOutbox()` wysyła kolejkę
(`POST` z `text/plain`, bez preflight CORS) i usuwa wpis dopiero po odpowiedzi `{"status":"ok"}`.
Ponawianie: przy końcu gry, przy starcie, po zdarzeniu `online` i co 60 s.

Po zmianie `apps-script/Code.gs` wklej nowy kod do edytora Apps Script i zaktualizuj istniejące wdrożenie
(**Wdróż → Zarządzaj wdrożeniami → Edytuj → Wersja: Nowa wersja**), a nie „Nowe wdrożenie” — adres `/exec` zostaje ten sam.
Kod jest też osadzony w `INSTRUKCJA.html` (test `guide embeds the current Code.gs` pilnuje, żeby był aktualny).

### Strona i aplikacja: które pliki są publiczne

`tools/public-files.js` wylicza pliki, które trafiają na stronę i do aplikacji
(`index.html`, `gra.html`, `regulamin.html`, `osadz.html`, `css/`, `js/`, `fonts/`, `quiz/`).
`node tools/build-site.js <folder>` czyści folder i kopiuje do niego tylko te pliki.
Testy `tests/public-*.test.js` pilnują, żeby w repozytorium nie było kluczy, plików CSV,
prawdziwych numerów telefonów ani pełnego adresu arkusza poza `js/config.js`.

### Aplikacja na tablet (APK)

Projekt w `android/` (Java, jedno okno WebView). Strony są wbudowane w aplikację
(`assets/www`, składane przez `tools/build-site.js`) i otwierane spod
`https://appassets.androidplatform.net/assets/www/index.html`. `PadBridge.java` czyta pad
i wpisuje jego stan do `window.nativePad` (WebView nie ma Gamepad API). Ikona:
`node tools/make-icon.js`.

APK buduje GitHub Actions (`.github/workflows/android.yml`):

- ręcznie (**Actions → Aplikacja na tablet (APK) → Run workflow**) — plik testowy
  `eska-winter-patrol-0.0.<numer>-test.apk` w wynikach budowy;
- po wypchnięciu tagu `v1.2.3` — wydanie na GitHubie z plikiem `eska-winter-patrol-1.2.3.apk`.

Każda budowa ma większy numer wersji (`versionCode` = numer uruchomienia), więc nowy plik
instaluje się na starym bez odinstalowania (i bez utraty niewysłanych wyników).

**Klucz do podpisu — raz, na swoim Macu.** Klucz i hasło trzymaj poza GitHubem
(np. w menedżerze haseł); bez nich nie da się zainstalować nowej wersji na starej.
Do repozytorium nie trafia nigdy (`.gitignore` blokuje `*.p12`, `*.jks`, `*.keystore`, `*.pem`).

```bash
openssl req -x509 -newkey rsa:4096 -sha256 -days 10950 -nodes -subj "/CN=ESKA Winter Patrol" -keyout eska-key.pem -out eska-cert.pem
```

```bash
openssl pkcs12 -export -inkey eska-key.pem -in eska-cert.pem -name eska -out eska-release.p12
```

```bash
base64 -i eska-release.p12 | gh secret set ANDROID_KEYSTORE_BASE64
```

```bash
gh secret set ANDROID_KEYSTORE_PASSWORD
```

```bash
gh secret set ANDROID_KEY_ALIAS --body eska
```

```bash
rm eska-key.pem eska-cert.pem
```

Drugie polecenie pyta o hasło do pliku; `gh secret set ANDROID_KEYSTORE_PASSWORD` pyta o to samo hasło.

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
