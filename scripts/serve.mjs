import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

const filenames = {
  '/': ['index.html', 'text/html'],
  '/index.html': ['index.html', 'text/html'],
  '/style.css': ['style.css', 'text/css'],
  '/app.mjs': ['app.mjs', 'text/javascript'],
  '/game.mjs': ['game.mjs', 'text/javascript'],
  '/settlement.mjs': ['settlement.mjs', 'text/javascript'],
};
const routes = new Map(Object.entries(filenames).map(([path, [file, contentType]]) => [
  path, [readFileSync(new URL(`../${file}`, import.meta.url)), `${contentType}; charset=utf-8`],
]));
const port = Number(process.env.PORT ?? 4173);

createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const route = routes.get(request.url.split('?')[0]);
  if (!route) {
    response.writeHead(404).end('Not found');
    return;
  }
  const [content, type] = route;
  response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  response.end(request.method === 'HEAD' ? undefined : content);
}).listen(port, '127.0.0.1', () => {
  process.stdout.write(`Beacon Game QA: http://127.0.0.1:${port}\n`);
});
