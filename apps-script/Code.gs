/**
 * RETRO SNOWBOARD ARCADE — zapis wyników do arkusza Google.
 *
 * Ten kod wklejasz w arkuszu: Rozszerzenia → Apps Script.
 * Potem: Wdróż → Nowe wdrożenie → Aplikacja internetowa,
 * Wykonaj jako: Ja, Kto ma dostęp: Każdy.
 * Pełna instrukcja: plik INSTRUKCJA.html w folderze gry.
 *
 * Co robi:
 *  - doPost: gra wysyła tu wynik po każdym zjeździe; dopisujemy wiersz
 *    do zakładki "Wyniki" (tworzy się sama). Ten sam wynik wysłany
 *    drugi raz (po zerwanym połączeniu) NIE zostanie dopisany ponownie.
 *  - doGet: gra pobiera stąd TOP 5 — tylko imiona i wyniki,
 *    numery telefonów nigdy nie opuszczają arkusza.
 *
 * Nowa tabela TOP 5 (np. na kolejną imprezę): zmień nazwę zakładki
 * "Wyniki" na inną, np. "Wyniki – impreza 1". Skrypt założy nową, pustą.
 *
 * Nie wstawiaj, nie przesuwaj i nie usuwaj kolumn w zakładce "Wyniki" —
 * skrypt czyta je po kolejności (A–F).
 */

// Poniższa linijka ogranicza skrypt do TEGO jednego arkusza
// (Google poprosi o dostęp tylko do niego, a nie do wszystkich Twoich arkuszy).
/** @OnlyCurrentDoc */

var SHEET_NAME = 'Wyniki';
var HEADERS = ['Data i czas', 'Imię', 'Telefon', 'Wynik', 'Maks. kombo', 'ID'];
var ID_COLUMN = 6;

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    var data = JSON.parse(e.postData.contents);
    var id = String(data.id || '').replace(/[^\w-]/g, '').slice(0, 64);
    var sheet = getOrCreateSheet_();

    if (id && idExists_(sheet, id)) {
      return json_({ status: 'ok' });
    }

    var when = new Date(data.timestamp);
    if (isNaN(when.getTime())) when = new Date();
    var phone = String(data.phone || '').replace(/[^0-9+ ]/g, '').replace(/ {2,}/g, ' ').trim().slice(0, 32);

    sheet.appendRow([
      when,
      asText_(cleanName_(data.name) || 'GRACZ'),
      phone ? asText_(phone) : '',
      Math.max(0, Math.floor(Number(data.score) || 0)),
      Math.max(1, Math.floor(Number(data.maxCombo) || 1)),
      asText_(id)
    ]);
    // Zatwierdź zapis, zanim zwolnimy blokadę — inaczej równoległe wysłanie
    // tego samego wyniku mogłoby nie zobaczyć tego wiersza i dopisać duplikat.
    SpreadsheetApp.flush();
    return json_({ status: 'ok' });
  } catch (err) {
    return json_({ status: 'error', message: String((err && err.message) || err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) return json_([]);
  return json_(topFive_(sheet.getDataRange().getValues().slice(1)));
}

// Najlepszy wynik każdego gracza (imię + cyfry telefonu), malejąco, max 5.
function topFive_(rows) {
  var best = {};
  rows.forEach(function (row) {
    var name = cleanName_(String(row[1] || '').replace(/^'/, ''));
    var score = Math.floor(Number(row[3]) || 0);
    if (!name || score <= 0) return;
    var key = name + '|' + String(row[2] || '').replace(/\D/g, '');
    if (!best[key] || score > best[key].score) best[key] = { name: name, score: score };
  });
  return Object.keys(best)
    .map(function (key) { return best[key]; })
    .sort(function (a, b) { return b.score - a.score; })
    .slice(0, 5);
}

function getOrCreateSheet_() {
  var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    SpreadsheetApp.flush();
  }
  return sheet;
}

function idExists_(sheet, id) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return false;
  var ids = sheet.getRange(2, ID_COLUMN, lastRow - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === id) return true;
  }
  return false;
}

function cleanName_(name) {
  return String(name == null ? '' : name).trim().toUpperCase().slice(0, 12);
}

// Apostrof na początku zmusza arkusz, żeby zapisał wartość jako zwykły tekst
// (sam apostrof nie jest widoczny). Bez niego imię "007" stałoby się liczbą 7,
// "1-2" datą, a tekst zaczynający się od "=" — formułą.
function asText_(value) {
  return "'" + value;
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
