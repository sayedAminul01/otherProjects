// www/ ki saari files ko ek Worker (cloudflare/worker.js) me daalta hai.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', 'www');
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json'
};
const files = {};
for (const name of fs.readdirSync(root, { recursive: true })) {
  const full = path.join(root, name);
  if (!fs.statSync(full).isFile()) continue;
  const type = types[path.extname(name)];
  if (!type) throw new Error('Is file ka type pata nahi: ' + name);
  const url = name === 'index.html' ? '/' : '/' + name.split(path.sep).join('/');
  files[url] = [type, fs.readFileSync(full).toString('base64')];
}
fs.writeFileSync(path.join(__dirname, 'worker.js'), `const FILES = ${JSON.stringify(files)};
export default {
  fetch(request) {
    let path = new URL(request.url).pathname;
    if (path === '/index.html') path = '/';
    if (!Object.hasOwn(FILES, path)) return new Response('Not found', { status: 404 });
    const [type, data] = FILES[path];
    return new Response(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)), {
      headers: { 'content-type': type, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }
    });
  }
};
`);
