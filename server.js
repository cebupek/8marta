const http = require('http');
const fs   = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;

// ---- HTTP SERVER ----
const server = http.createServer((req, res) => {
  if (req.url === '/ping') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', time: new Date().toISOString() }));
    return;
  }

  // Serve index.html for /
  const filePath = req.url === '/'
    ? path.join(__dirname, 'index.html')
    : path.join(__dirname, req.url);

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 - Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const types = {
      '.html': 'text/html; charset=utf-8',
      '.js':   'application/javascript',
      '.css':  'text/css',
      '.png':  'image/png',
      '.jpg':  'image/jpeg',
      '.svg':  'image/svg+xml',
      '.ico':  'image/x-icon',
    };
    res.writeHead(200, { 'Content-Type': types[ext] || 'text/plain' });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`\n  Сервер запущен: http://localhost:${PORT}`);
  console.log(`  Пинг каждые 5 секунд\n`);
});

// ---- SELF-PING EVERY 5 SECONDS ----
let pingCount = 0;

function selfPing() {
  const options = {
    hostname: 'localhost',
    port: PORT,
    path: '/ping',
    method: 'GET',
    timeout: 3000,
  };

  const req = http.request(options, (res) => {
    let body = '';
    res.on('data', chunk => body += chunk);
    res.on('end', () => {
      pingCount++;
      try {
        const data = JSON.parse(body);
        console.log(`[Ping #${pingCount}] OK - ${data.time}`);
      } catch {
        console.log(`[Ping #${pingCount}] OK`);
      }
    });
  });

  req.on('error', (err) => {
    console.warn(`[Ping #${pingCount + 1}] Ошибка: ${err.message}`);
  });

  req.on('timeout', () => {
    console.warn(`[Ping #${pingCount + 1}] Таймаут`);
    req.destroy();
  });

  req.end();
}

// Запускаем первый пинг через 1 секунду после старта,
// затем каждые 5 секунд
setTimeout(() => {
  selfPing();
  setInterval(selfPing, 5000);
}, 1000);

// ---- GRACEFUL SHUTDOWN ----
process.on('SIGINT', () => {
  console.log('\n  Сервер остановлен');
  server.close(() => process.exit(0));
});
