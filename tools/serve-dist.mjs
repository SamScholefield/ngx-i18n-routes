#!/usr/bin/env node
/**
 * serve-dist.mjs
 * ---------------------------------------------------------------------------
 * Serves a built single-page app the way a production host does: files from
 * the build output, and `index.html` for every other path, so that a deep link
 * such as /benutzer/alle reaches the app.
 *
 *   node tools/serve-dist.mjs <directory> [port]
 *
 * Used by the browser tests of the demo app (apps/test-app/playwright.config.ts).
 * It has no dependencies and listens on 127.0.0.1 only.
 * ---------------------------------------------------------------------------
 */

import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';

const CONTENT_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

const [directoryArgument, portArgument = '4310'] = process.argv.slice(2);
if (!directoryArgument) {
  console.error('Usage: node tools/serve-dist.mjs <directory> [port]');
  process.exit(1);
}

const root = resolve(directoryArgument);
const index = join(root, 'index.html');
if (!existsSync(index)) {
  console.error(`No index.html in ${root}. Build the app first.`);
  process.exit(1);
}

const server = createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
  const candidate = normalize(join(root, path));
  const insideRoot = candidate === root || candidate.startsWith(root + sep);
  const isFile = insideRoot && existsSync(candidate) && statSync(candidate).isFile();

  // A path that looks like a file but is not there is a real 404: answering it
  // with the app's HTML would hide a missing script or translation file.
  if (!isFile && extname(path) !== '') {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Not found');
    return;
  }

  const file = isFile ? candidate : index;
  response.writeHead(200, {
    'content-type': CONTENT_TYPES[extname(file)] ?? 'application/octet-stream',
    // The tests rebuild and re-serve: nothing may come from a cache.
    'cache-control': 'no-store',
  });
  createReadStream(file).pipe(response);
});

server.listen(Number(portArgument), '127.0.0.1', () => {
  console.log(`Serving ${root} at http://127.0.0.1:${portArgument}`);
});
