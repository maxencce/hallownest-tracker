// Les 112 âmes : une par pour cent.
const GROUP = 'p112';
// Rangées à peu près égales sur grand écran ; une section ajoutée plus tard se place à la fin.
const ROWS = ['bosses', 'equipment', 'nailUpgrades', 'nailArts', 'spells', 'maskShards', 'vesselFragments', 'dreamNail', 'colosseum',
  'charms', 'warriorDreams', 'dreamers', 'grimmTroupe', 'lifeblood', 'godmaster'];
const PIECES = { maskShards: 4, vesselFragments: 3 }; // fragments pour un pour cent

const ORDER = { done: 0, partial: 1, available: 2, blocked: 3, na: 4 };

function pieceMarks(section, results, size) {
  const done = results.filter(([status]) => status === 'done').length;
  return Array.from({ length: Math.floor(results.length / size) }, (_m, i) => {
    const have = Math.max(0, Math.min(size, done - i * size));
    return { section, have, size, status: have === size ? 'done' : have ? 'partial' : 'available' };
  });
}

function entryMarks(catalog, section, results, blocked) {
  const worth = catalog.pct(section);
  return catalog.entries(section).flatMap((entry, i) => {
    const status = results[i][0];
    const shown = status === 'todo' || status === 'partial' ? (blocked.has(entry.k) ? 'blocked' : 'available') : status;
    return Array.from({ length: worth }, () => ({ section, key: entry.k, status: shown }));
  });
}

/** Une liste d'âmes par section, les allumées d'abord. */
export function completionMarks(catalog, state) {
  const blocked = new Set(state.advice.blocked.map(b => b.k));
  const rank = section => (ROWS.includes(section) ? ROWS.indexOf(section) : ROWS.length);
  const sections = [...catalog.groups.find(g => g.id === GROUP).sections].sort((a, b) => rank(a) - rank(b));
  return sections.map(section => {
    const results = state.res[section];
    const marks = PIECES[section] ? pieceMarks(section, results, PIECES[section]) : entryMarks(catalog, section, results, blocked);
    return marks.sort((a, b) => ORDER[a.status] - ORDER[b.status]);
  });
}
