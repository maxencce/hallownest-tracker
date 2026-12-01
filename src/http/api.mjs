// Routes de l'API, toutes en lecture.
const sendJson = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
};

const notFound = res => sendJson(res, 404, { error: { m: 'error.notFound' } });

function readSlot(url) {
  const value = url.searchParams.get('slot');
  return /^\d$/.test(value ?? '') ? +value : null;
}

const RANKING_LANGUAGE = 'en'; // le wiki est en anglais

export function createApi({ tracker, catalog, wiki, events }) {
  const routes = {
    '/api/state': (_req, res, url) => sendJson(res, 200, tracker.state(readSlot(url))),

    '/api/catalog': (_req, res) => sendJson(res, 200, { ...catalog.catalog, languages: catalog.languages }),

    '/api/locale': (_req, res, url) => {
      const locale = catalog.locale(url.searchParams.get('lang') ?? '');
      return locale ? sendJson(res, 200, locale) : notFound(res);
    },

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
  return (req, res, url) => {
    if (!Object.hasOwn(routes, url.pathname)) return false;
    routes[url.pathname](req, res, url);
    return true;
  };
}
