// Classe les images d'une page selon leur ressemblance avec la description anglaise de l'élément.
const STOP = new Set(('the and for from with near found room area into that this above below left right top bottom side inside behind after before ' +
  'requires require requiring can not one two three use using via end far just next where which there their they them its has have been being will when ' +
  'then than also only some more most very path main way upper lower part entrance location locations reward rewards given defeating defeat').split(' '));

const WEIGHT = { word: 1, pageWord: 0.2, map: 0.6, area: 5 };
const MIN_AREA_LENGTH = 4;

const normalize = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/’/g, "'").toLowerCase();
const words = s => normalize(String(s ?? '')).split(/[^a-z']+/).filter(w => w.length > 2 && !STOP.has(w));
const readable = link => decodeURIComponent(link).replace(/[_#]/g, ' ');

/** "The Hive: mask shard room." → "hive" */
function areaOf(hint) {
  const [area, detail] = hint.split(/:(.*)/s);
  return detail ? normalize(area).replace(/^the /, '').trim() : '';
}

export function rankImages({ name, hint, link }, images) {
  const wanted = new Set(words(`${name} ${hint} ${readable(link)}`));
  const pageWords = new Set(words(readable(link.split('#')[0])));
  const area = areaOf(hint);
  const score = image => {
    let total = image.map ? WEIGHT.map : 0;
    for (const w of new Set(words(image.cap))) if (wanted.has(w)) total += pageWords.has(w) ? WEIGHT.pageWord : WEIGHT.word;
    if (area.length >= MIN_AREA_LENGTH && normalize(image.cap).includes(area)) total += WEIGHT.area;
    return total;
  };
  return images.map((image, i) => ({ image, i, score: score(image) })).sort((a, b) => b.score - a.score || a.i - b.i).map(x => x.image);
}
