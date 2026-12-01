// Routes de l'API. Les lectures sont en GET ; les deux seules actions (choix du dossier du jeu) sont en POST.
const MAX_BODY_BYTES = 4096;
const RANKING_LANGUAGE = 'en'; // le wiki est en anglais

const sendJson = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
};

const notFound = res => sendJson(res, 404, { error: { m: 'error.notFound' } });

function readSlot(url) {
  const value = url.searchParams.get('slot');
  return /^\d$/.test(value ?? '') ? +value : null;
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new Error('requête trop longue');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export function createApi({ tracker, catalog, wiki, events, game, browse }) {
  const choose = (res, path) => {
    const error = game.choose(path);
    sendJson(res, error ? 422 : 200, { ...game.status(), ...(error && { error }) });
  };

  const reads = {
    '/api/state': (_req, res, url) => sendJson(res, 200, tracker.state(readSlot(url))),

    '/api/catalog': (_req, res) => sendJson(res, 200, { ...catalog.catalog, languages: catalog.languages }),

    '/api/locale': (_req, res, url) => {
      const locale = catalog.locale(url.searchParams.get('lang') ?? '');
      return locale ? sendJson(res, 200, locale) : notFound(res);
    },

    '/api/game': (_req, res) => sendJson(res, 200, game.status()),

    // Seules les pages citées par le catalogue peuvent être demandées : ce n'est pas un proxy ouvert.
    '/api/wiki': async (_req, res, url) => {
      const section = url.searchParams.get('section') ?? '', key = url.searchParams.get('key') ?? '';
      const entry = Object.hasOwn(catalog.catalog.sections, section) ? catalog.entry(section, key) : null;
      if (!entry?.w) return notFound(res);
      const [name, hint] = catalog.locale(RANKING_LANGUAGE).entries[section][key];
      try {
        sendJson(res, 200, { images: await wiki.imagesFor({ name, hint, link: entry.w }) });
      } catch (error) {
        sendJson(res, 502, { error: { m: 'error.wiki', p: { reason: error.message } } });
      }
    },

    '/api/events': (req, res) => events.subscribe(req, res),
  };

  const actions = {
    '/api/game': async (req, res) => {
      let body;
      try { body = await readJson(req); } catch { return sendJson(res, 400, { error: { m: 'game.error.empty' } }); }
      choose(res, body?.path);
    },

    '/api/game/browse': async (_req, res) => {
      const path = await browse();
      return path ? choose(res, path) : sendJson(res, 200, { ...game.status(), cancelled: true });
    },
  };

  return (req, res, url) => {
    const isAction = req.method === 'POST';
    const routes = isAction ? actions : reads;
    if (Object.hasOwn(routes, url.pathname)) routes[url.pathname](req, res, url);
    else if (isAction) sendJson(res, 405, { error: { m: 'error.notFound' } });
    else return false;
    return true;
  };
}
