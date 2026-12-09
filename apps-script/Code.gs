/**
 * ESKA WINTER PATROL — zapis wyników i limit prób w arkuszu Google.
 *
 * Ten kod wklejasz w arkuszu: Rozszerzenia → Apps Script.
 * Potem: Wdróż → Nowe wdrożenie → Aplikacja internetowa,
 * Wykonaj jako: Ja, Kto ma dostęp: Każdy.
 * Pełna instrukcja: plik INSTRUKCJA.html w folderze gry.
 *
 * Co robi:
 *  - doPost {action: 'start'}: gra pyta tu przed każdym zjazdem, czy numer
 *    telefonu ma jeszcze próbę. Każda próba to wiersz w zakładce "Próby"
 *    (tworzy się sama). Gdy numer ma już LIMIT_PROB prób — odmowa.
 *  - doPost z wynikiem: gra wysyła tu wynik po każdym zjeździe; dopisujemy
 *    wiersz do zakładki "Wyniki" (tworzy się sama). Ten sam wynik wysłany
 *    drugi raz (po zerwanym połączeniu) NIE zostanie dopisany ponownie.
 *    Zjazd rozegrany bez internetu dopisuje swoją próbę dopiero teraz;
 *    jeśli numer miał już komplet prób, wynik dostaje w kolumnie
 *    "Sprawdzenie" napis PONAD LIMIT.
 *  - doGet: gra pobiera stąd TOP 5 — tylko imiona i wyniki,
 *    numery telefonów nigdy nie opuszczają arkusza.
 *
 * Kolumna "Sprawdzenie" (G) w zakładce "Wyniki": wynik liczy się do TOP 5
 * tylko wtedy, gdy ta komórka jest pusta. Wpisz w niej cokolwiek
 * (np. UKRYTY), żeby ukryć wynik w TOP 5.
 *
 * Dodatkowe próby dla numeru: usuń jego wiersze w zakładce "Próby".
 *
 * Nowy konkurs (np. po testach): zmień nazwy zakładek "Wyniki" i "Próby"
 * na inne, np. "Wyniki – testy" i "Próby – testy". Skrypt założy nowe, puste.
 *
 * Nie wstawiaj, nie przesuwaj i nie usuwaj kolumn w zakładkach "Wyniki"
 * i "Próby" — skrypt czyta je po kolejności.
 */

// Poniższa linijka ogranicza skrypt do TEGO jednego arkusza
// (Google poprosi o dostęp tylko do niego, a nie do wszystkich Twoich arkuszy).
/** @OnlyCurrentDoc */

// Ile prób ma jeden numer telefonu (regulamin, rozdział C, pkt 2).
var LIMIT_PROB = 5;

var SHEET_NAME = 'Wyniki';
var HEADERS = ['Data i czas', 'Imię', 'Telefon', 'Wynik', 'Maks. kombo', 'ID', 'Sprawdzenie'];
var ID_COLUMN = 6;
var CHECK_COLUMN = 7;

var TRIES_SHEET_NAME = 'Próby';
var TRIES_HEADERS = ['Data i czas', 'Telefon', 'Nr próby', 'ID próby', 'Zapisana przy'];

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    var data = JSON.parse(e.postData.contents) || {};
    var reply = data.action === 'start' ? startTry_(data) : saveResult_(data);
    // Zatwierdź zapis, zanim zwolnimy blokadę — inaczej równoległe wysłanie
    // mogłoby nie zobaczyć tego wiersza i dopisać duplikat albo próbę ponad limit.
    SpreadsheetApp.flush();
    return json_(reply);
  } catch (err) {
    return json_({ status: 'error', message: String((err && err.message) || err) });
  } finally {
    lock.releaseLock();
  }
}

// Przed zjazdem: {status: 'ok', used, limit} — można grać, to jest próba nr used;
// {status: 'limit', used, limit} — numer wykorzystał już wszystkie próby.
function startTry_(data) {
  var phone = phoneDigits_(data.phone);
  if (!phone) return { status: 'error', message: 'Numer telefonu musi mieć 9 cyfr.' };
  var tryId = cleanId_(data.tryId);
  if (!tryId) return { status: 'error', message: 'Brak ID próby.' };

  var sheet = getOrCreateTriesSheet_();
  var tries = triesOf_(sheet, phone);
  if (tries.numbers[tryId]) {
    // ta sama prośba wysłana drugi raz (np. po zerwanym połączeniu)
    return { status: 'ok', used: tries.numbers[tryId], limit: LIMIT_PROB };
  }
  if (tries.count >= LIMIT_PROB) {
    return { status: 'limit', used: tries.count, limit: LIMIT_PROB };
  }
  sheet.appendRow([new Date(), asText_(formatPhone_(phone)), tries.count + 1, asText_(tryId), 'STARCIE']);
  return { status: 'ok', used: tries.count + 1, limit: LIMIT_PROB };
}

function saveResult_(data) {
  var id = cleanId_(data.id);
  var sheet = getOrCreateSheet_();

  if (id && idExists_(sheet, id)) {
    return { status: 'ok' };
  }

  var when = new Date(data.timestamp);
  if (isNaN(when.getTime())) when = new Date();
  var phone = String(data.phone || '').replace(/[^0-9+ ]/g, '').replace(/ {2,}/g, ' ').trim().slice(0, 32);
  var check = checkTryOfResult_(data, id, when);

  sheet.appendRow([
    when,
    asText_(cleanName_(data.name) || 'GRACZ'),
    phone ? asText_(phone) : '',
    Math.max(0, Math.floor(Number(data.score) || 0)),
    Math.max(1, Math.floor(Number(data.maxCombo) || 1)),
    asText_(id),
    check
  ]);
  return { status: 'ok' };
}

// Każdy wynik to jedna próba jego numeru. Zwykle gra zapisała ją już przy starcie;
// jeśli nie (zjazd bez internetu albo wynik wysłany z pominięciem gry), dopisujemy
// ją teraz. Zwraca tekst do kolumny "Sprawdzenie" — pusty, gdy wynik się liczy.
function checkTryOfResult_(data, id, when) {
  var phone = phoneDigits_(data.phone);
  if (!phone) return 'BEZ NUMERU';
  var tryId = cleanId_(data.tryId) || id;
  if (!tryId) return 'BEZ ID';

  var sheet = getOrCreateTriesSheet_();
  var tries = triesOf_(sheet, phone);
  if (tries.numbers[tryId]) return tries.numbers[tryId] > LIMIT_PROB ? 'PONAD LIMIT' : '';
  var number = tries.count + 1;
  sheet.appendRow([when, asText_(formatPhone_(phone)), number, asText_(tryId), 'WYNIKU']);
  return number > LIMIT_PROB ? 'PONAD LIMIT' : '';
}

// Ile prób ma numer i który numer próby ma każde ID: {count, numbers: {ID: nr}}.
// Liczymy wiersze, a nie kolumnę "Nr próby" — po usunięciu wierszy numer
// znowu ma wolne próby.
function triesOf_(sheet, phone) {
  var result = { count: 0, numbers: {} };
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return result;
  var rows = sheet.getRange(2, 2, lastRow - 1, 3).getValues(); // B–D: telefon, nr próby, ID próby
  for (var i = 0; i < rows.length; i++) {
    if (phoneDigits_(rows[i][0]) !== phone) continue;
    result.count++;
    result.numbers[String(rows[i][2])] = result.count;
  }
  return result;
}

function doGet(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) return json_([]);
  return json_(topFive_(sheet.getDataRange().getValues().slice(1)));
}

// Najlepszy wynik każdego gracza (imię + cyfry telefonu), malejąco, max 5.
// Wyniki z czymkolwiek w kolumnie "Sprawdzenie" się nie liczą.
function topFive_(rows) {
  var best = {};
  rows.forEach(function (row) {
    var check = row[CHECK_COLUMN - 1];
    if (String(check == null ? '' : check).trim() !== '') return;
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
  } else if (!sheet.getRange(1, CHECK_COLUMN).getValue()) {
    // zakładka sprzed limitu prób: dopisz nagłówek nowej kolumny
    sheet.getRange(1, CHECK_COLUMN).setValue(HEADERS[CHECK_COLUMN - 1]);
  }
  return sheet;
}

function getOrCreateTriesSheet_() {
  var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = spreadsheet.getSheetByName(TRIES_SHEET_NAME);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(TRIES_SHEET_NAME);
    sheet.appendRow(TRIES_HEADERS);
    sheet.setFrozenRows(1);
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

// 9 cyfr numeru albo '' — tak samo jak w grze (js/scores.js, phoneNumberDigits):
// odstępy i kreski bez znaczenia, początek +48 / 0048 / 48 pomijany.
function phoneDigits_(raw) {
  var digits = String(raw == null ? '' : raw).replace(/\D/g, '');
  if (digits.length === 13 && digits.indexOf('0048') === 0) digits = digits.slice(4);
  else if (digits.length === 11 && digits.indexOf('48') === 0) digits = digits.slice(2);
  return /^\d{9}$/.test(digits) ? digits : '';
}

// '600123456' → '600 123 456'
function formatPhone_(digits) {
  return digits.slice(0, 3) + ' ' + digits.slice(3, 6) + ' ' + digits.slice(6);
}

function cleanId_(id) {
  return String(id || '').replace(/[^\w-]/g, '').slice(0, 64);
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
