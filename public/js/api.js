// Appels au serveur local.
async function getJson(path, params = {}) {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== null && value !== undefined));
  const response = await fetch(query.size ? `${path}?${query}` : path);
  return response.json();
}

async function postJson(path, body = {}) {
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return response.json();
}

export const api = {
  catalog: () => getJson('/api/catalog'),
  locale: lang => getJson('/api/locale', { lang }),
  state: slot => getJson('/api/state', { slot }),
  game: () => getJson('/api/game'),
  setGame: path => postJson('/api/game', { path }),
  browseGame: () => postJson('/api/game/browse'),
  wiki: (section, key) => getJson('/api/wiki', { section, key }),
};
