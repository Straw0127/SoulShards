// SOULSHARD dev server: serves the project folder and (for the asset slicer tool only)
// accepts POST /__save?path=assets/... to write sliced sprite PNGs into the assets folder.
// Usage: node tools/dev-server.js  (then open http://localhost:5173)
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT) || 5173;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.md': 'text/markdown',
};

function safe(p) {
  const full = path.resolve(ROOT, '.' + path.sep + p);
  return full.startsWith(ROOT) ? full : null;
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'POST' && url.pathname === '/__save') {
    const rel = url.searchParams.get('path') || '';
    const target = safe(rel);
    if (!target || !rel.startsWith('assets/') || !target.endsWith('.png')) { res.writeHead(400); return res.end('bad path'); }
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const body = Buffer.concat(chunks).toString('utf8');
      const b64 = body.replace(/^data:image\/png;base64,/, '');
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, Buffer.from(b64, 'base64'));
      res.writeHead(200); res.end('ok');
    });
    return;
  }
  let file = safe(decodeURIComponent(url.pathname));
  if (!file) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': /\.(png|webp|jpe?g|gif)$/i.test(file) ? 'max-age=600' : 'no-cache' });
    res.end(data);
  });
}).listen(PORT, () => console.log(`SOULSHARD dev server: http://localhost:${PORT}`));
