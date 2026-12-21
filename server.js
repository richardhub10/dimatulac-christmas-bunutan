/**
 * Zero-dependency Node.js static server for Railway deployment.
 * Listens on 0.0.0.0:$PORT (default 3000) and serves the Dimatulac Bunutan SPA.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ROOT_DIR = __dirname;

const PUBLIC_FILES = new Set([
  '/index.html',
  '/styles.css',
  '/data.js',
  '/algorithm.js',
  '/confetti.js',
  '/audio.js',
  '/keepsake.js',
  '/cloud.js',
  '/app.js',
  '/family-portrait.jpg',
  '/lolo-peek.png',
  '/tito-peek.png',
  '/lolo-voice.mp3'
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.aac': 'audio/aac',
  '.mp3': 'audio/mpeg',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  // Railway healthcheck endpoint
  if (urlPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ status: 'ok', app: 'dimatulac-christmas-bunutan' }));
    return;
  }

  const normalized = urlPath === '/' ? '/index.html' : path.posix.normalize(urlPath);
  if (!PUBLIC_FILES.has(normalized)) {
    // SPA fallback to index.html for unknown routes
    const fallbackPath = path.join(ROOT_DIR, 'index.html');
    fs.readFile(fallbackPath, (err, data) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Internal Server Error');
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache'
      });
      res.end(data);
    });
    return;
  }

  const filePath = path.join(ROOT_DIR, normalized.slice(1));
  const ext = path.extname(filePath).toLowerCase();

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=300',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(data);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Dimatulac Christmas Bunutan server running on http://${HOST}:${PORT}`);
});
