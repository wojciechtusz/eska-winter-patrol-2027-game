// Czy strona działa w aplikacji na tablet (APK)? Aplikacja dopisuje do nazwy
// przeglądarki „EskaWinterPatrolApp/<wersja>” (android/…/MainActivity.java).

// '… EskaWinterPatrolApp/1.2.0' → '1.2.0'; zwykła przeglądarka → null.
function appVersionFromUserAgent(ua) {
    const match = /\bEskaWinterPatrolApp\/([0-9A-Za-z.\-]+)/.exec(String(ua || ''));
    return match ? match[1] : null;
}

function isApp() {
    return appVersionFromUserAgent(window.navigator && window.navigator.userAgent) !== null;
}
