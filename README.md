# Retro Snowboard Arcade

**Jak uruchomić grę i podłączyć arkusz Google: otwórz plik [`INSTRUKCJA.html`](INSTRUKCJA.html)**
(dwuklik — otworzy się w przeglądarce). Tam jest wszystko krok po kroku.

---

## Dla programistów

Gra działa bez serwera i bez budowania — `index.html` otwierany prosto z dysku (`file://`),
dlatego skrypty to zwykłe `<script src>` (nie moduły ES), ładowane w tej kolejności:

| Plik | Co robi |
|------|---------|
| `js/config.js` | `window.GAME_CONFIG.sheetsUrl` — adres Apps Script (jedyny plik edytowany przez obsługę) |
| `js/audio.js` | dźwięki (Web Audio API) |
| `js/ui.js` | toast, tabela TOP 5, linia statusu Sheets |
| `js/scores.js` | wyniki: kopia lokalna, kolejka wysyłki z ponawianiem, TOP 5, eksport CSV |
| `js/keyboard.js` | klawiatura ekranowa i pola imię/telefon |
| `js/game.js` | stan gry, logika zjazdu, start i koniec gry |
| `js/render.js` | rysowanie na canvas |
| `js/input.js` | pad, klawiatura (w tym Ctrl+Shift+E), dotyk |
| `js/main.js` | pętla gry i start |
| `css/style.css` | wygląd |
| `apps-script/Code.gs` | skrypt w arkuszu: `doPost` zapisuje wynik (bez duplikatów po ID), `doGet` zwraca TOP 5 bez telefonów |

Zapis wyników: `recordGameResult()` dopisuje wynik do kopii (`retro_snowboard_players_registry_pl`)
i kolejki (`retro_snowboard_outbox_pl`) w `localStorage`. `flushOutbox()` wysyła kolejkę
(`POST` z `text/plain`, bez preflight CORS) i usuwa wpis dopiero po odpowiedzi `{"status":"ok"}`.
Ponawianie: przy końcu gry, przy starcie, po zdarzeniu `online` i co 60 s.

### Testy (Node 22, bez zależności)

```bash
node --test "tests/*.test.js"
```

### Udawany arkusz do testów w przeglądarce

```bash
node tests/fake-sheet-server.js 8787
```

Potem w `js/config.js` ustaw tymczasowo `sheetsUrl: "http://localhost:8787/exec"`.
`GET http://localhost:8787/rows` pokazuje zapisane wiersze. Przed oddaniem przywróć adres w `config.js`.

Plan i projekt zmian: `docs/superpowers/`.
