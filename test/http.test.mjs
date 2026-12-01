import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.mjs';
import { ROOT, dataDir, encodeSave, emptySave } from './helpers.mjs';

const PORT = 41_987;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hallownest-test-'));
let app;

const get = (pathname, { headers = {}, method = 'GET', body } = {}) => new Promise((resolve, reject) => {
  http.request({ host: '127.0.0.1', port: PORT, path: pathname, method, headers: { host: `localhost:${PORT}`, ...headers } }, res => {
    let text = '';
    res.on('data', chunk => { text += chunk; }).on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: text }));
  }).on('error', reject).end(body);
});

before(async () => {
  fs.writeFileSync(path.join(dir, 'user1.dat'), encodeSave(emptySave({ geo: 77 })));
  app = createApp({ port: PORT, saveDir: dir, dataDir, publicDir: path.join(ROOT, 'public'), cacheFile: path.join(dir, 'cache.json'), iconDir: path.join(dir, 'icons'), settingsFile: path.join(dir, 'settings.json'), gameDir: path.join(dir, 'absent') });
  await new Promise(resolve => app.server.listen(PORT, '127.0.0.1', resolve));
});
after(() => { app.close(); fs.rmSync(dir, { recursive: true, force: true }); });

test('sert la page et l’état de la sauvegarde', async () => {
  assert.equal((await get('/')).status, 200);
  assert.equal(JSON.parse((await get('/api/state')).body).stats.geo, 77);
});

test('refuse les autres sites, les noms piégés et l’écriture', async () => {
  assert.equal((await get('/api/state', { headers: { host: 'evil.example' } })).status, 403);
  assert.equal((await get('/api/state', { headers: { 'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'cors' } })).status, 403);
  assert.equal((await get('/api/state', { method: 'DELETE' })).status, 405);
});

test('ne sort jamais du dossier public', async () => {
  for (const p of ['/img/..%2f..%2fuser1.dat', '/img/../user1.dat', '/../package.json', '/..%2fpackage.json', '/..%5cpackage.json', '/%2e%2e/src/main.mjs', '/%00', '/%']) assert.equal((await get(p)).status, 404, p);
});

test('le relais wiki n’accepte que les éléments du catalogue', async () => {
  for (const q of ['', '?section=bosses&key=inconnu', '?section=__proto__&key=x', '?section=constructor&key=name']) assert.equal((await get(`/api/wiki${q}`)).status, 404, q);
});

test('envoie une politique de sécurité stricte', async () => {
  const csp = (await get('/')).headers['content-security-policy'];
  assert.match(csp, /default-src 'none'/);
  assert.doesNotMatch(csp, /unsafe/);
});

test('une action n’est acceptée que de notre propre page', async () => {
  const own = { origin: `http://localhost:${PORT}`, 'content-type': 'application/json' };
  const post = (headers, pathname = '/api/game') => get(pathname, { method: 'POST', headers, body: '{"path":"x"}' });
  for (const headers of [{}, { ...own, origin: 'http://evil.example' }, { ...own, origin: 'http://localhost:1' }, { ...own, origin: 'null' },
    { ...own, 'content-type': 'text/plain' }, { ...own, 'sec-fetch-site': 'cross-site' }]) assert.equal((await post(headers)).status, 403);
  assert.equal((await post(own)).status, 422); // acceptée, mais le dossier est imposé
  assert.equal((await post(own, '/api/state')).status, 405);
  assert.equal((await get('/api/game', { method: 'POST', headers: own, body: 'x'.repeat(5000) })).status, 400);
  assert.equal(JSON.parse((await get('/api/game')).body).state, 'missing');
});
