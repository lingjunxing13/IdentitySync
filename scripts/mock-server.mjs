import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const page = await readFile(new URL('../mock/index.html', import.meta.url));
const server = createServer((req, res) => {
  if (req.method !== 'GET' || !['/profile/edit', '/profile/edit?broken=1'].includes(req.url)) { res.writeHead(404); res.end('Not found'); return; }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'none'; frame-ancestors 'none'" }); res.end(page);
});
server.on('error', error => { console.error('模拟服务启动失败：', error.message); process.exit(1); });
server.listen(4173, '127.0.0.1', () => console.log('模拟编辑页：http://localhost:4173/profile/edit （Ctrl+C 停止）'));
