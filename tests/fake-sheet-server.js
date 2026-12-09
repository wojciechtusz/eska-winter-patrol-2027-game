// Udawany arkusz Google do testów na własnym komputerze.
// Uruchamia prawdziwy apps-script/Code.gs na danych w pamięci.
//
//   node tests/fake-sheet-server.js [port]     (domyślnie 8787)
//
//   POST /exec  → doPost (zapis wyniku)
//   GET  /exec  → doGet  (TOP 5)
//   GET  /rows  → wszystkie wiersze zakładki Wyniki (podgląd); /rows?tab=Próby — próby
//
// Różnica wobec Google: prawdziwy arkusz odpowiada przekierowaniem
// na googleusercontent.com; tutaj odpowiedź przychodzi od razu.
const http = require('node:http');
const { createAppsScriptSandbox } = require('./helpers/apps-script-sandbox');

const port = Number(process.argv[2] || 8787);
const sheet = createAppsScriptSandbox();

function reply(res, status, body) {
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
    });
    res.end(body);
}

http.createServer((req, res) => {
    const { pathname, searchParams } = new URL(req.url, 'http://localhost');
    if (pathname === '/exec' && req.method === 'POST') {
        let body = '';
        req.setEncoding('utf8');
        req.on('data', (chunk) => { body += chunk; });
        req.on('end', () => {
            const out = sheet.context.doPost({ postData: { contents: body } });
            reply(res, 200, out.getContent());
        });
    } else if (pathname === '/exec' && req.method === 'GET') {
        reply(res, 200, sheet.context.doGet({}).getContent());
    } else if (pathname === '/rows' && req.method === 'GET') {
        reply(res, 200, JSON.stringify(sheet.rows(searchParams.get('tab') || 'Wyniki') || []));
    } else {
        reply(res, 404, JSON.stringify({ status: 'not found' }));
    }
}).listen(port, '127.0.0.1', () => {
    console.log(`Udawany arkusz działa: http://localhost:${port}/exec`);
});
