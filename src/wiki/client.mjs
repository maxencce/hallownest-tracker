// Appels à l'API du wiki (contenu CC BY-SA).
const API = 'https://hollowknight.wiki/mw/api.php';
const USER_AGENT = 'hallownest-tracker (local, read-only)';
const TIMEOUT_MS = 10_000;
const MAX_BYTES = 8 * 1024 * 1024;

async function readLimited(response) {
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > MAX_BYTES) throw new Error('page trop volumineuse');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export async function fetchPage(page, fetchImpl = fetch) {
  const query = new URLSearchParams({ action: 'parse', page, prop: 'text', redirects: '1', format: 'json', formatversion: '2' });
  const response = await fetchImpl(`${API}?${query}`, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`wiki ${response.status}`);
  const body = JSON.parse(await readLimited(response));
  if (body.error) throw new Error(body.error.info || body.error.code);
  return { title: body.parse.title, html: body.parse.text };
}
