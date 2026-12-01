// Extrait les grandes images (cartes, captures) d'une page du wiki.
export const IMAGE_HOST = 'cdn.wikimg.net';

const MIN_ROW_WIDTH = 200;
const MIN_FIGURE_WIDTH = 400;
const CAPTION_LOOKAHEAD = 2500;
const SKIP = /_SS_|Silksong|Concept|Sketch|Dialogue|Banner|Logo|Flag|Exclamation|Care_Instructions|\.svg$/i;
const MAP = /mapshot|location|map/i;

const decodeEntities = s => s.replace(/&nbsp;/g, ' ').replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(Math.min(+n, 0x10ffff))).replace(/&amp;/g, '&');
const strip = s => decodeEntities(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const absolute = src => (src.startsWith('//') ? `https:${src}` : src);

/** Le CDN ne sert que certaines tailles de vignette : on prend l'original pour la grande image. */
function original(src) {
  const url = absolute(src);
  const m = url.match(/^(.*)\/thumb(\/.+?\/[^/]+)\/\d+px-[^/]+$/);
  return m ? m[1] + m[2] : url;
}

function isTrusted(src) {
  try {
    const url = new URL(absolute(src));
    return url.protocol === 'https:' && url.hostname === IMAGE_HOST;
  } catch { return false; }
}

function fileName(src) {
  const m = src.match(/\/thumb\/.+?\/.+?\/([^/]+)\/\d+px-[^/]+$/) ?? src.match(/\/([^/]+)$/);
  try { return decodeURIComponent(m?.[1] ?? ''); } catch { return ''; }
}

function readTag(tag) {
  const attribute = name => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] ?? '';
  const src = decodeEntities(attribute('src'));
  return { src, width: +attribute('data-file-width') || 0, file: fileName(src), alt: decodeEntities(attribute('alt')) };
}

const usable = (image, minWidth) => image.src && image.width >= minWidth && !SKIP.test(image.file) && isTrusted(image.src);
const toImage = ({ src }, cap, map) => ({ src: original(src), thumb: absolute(src), cap, map });

/** Tableaux de lieux (larves, éclats, sceaux…) : une carte par ligne, légende = texte de la ligne. */
function* rowImages(html) {
  for (const [row] of html.matchAll(/<tr\b[\s\S]*?<\/tr>/g)) {
    const images = [...row.matchAll(/<img\b[^>]*>/g)].map(m => readTag(m[0])).filter(i => usable(i, MIN_ROW_WIDTH));
    if (!images.length) continue;
    const cap = strip(row.replace(/<img\b[^>]*>/g, '').replace(/<\/t[dh]>/g, ' · ')).replace(/(\s·)+\s*$/, '').replace(/^\s*·\s*/, '');
    for (const image of images) yield [image.file, toImage(image, cap, MAP.test(image.file))];
  }
}

function captionAfter(html, index) {
  const m = html.slice(index, index + CAPTION_LOOKAHEAD).match(/<figcaption>([\s\S]*?)<\/figcaption>|<div class="gallerytext">([\s\S]*?)<\/div>/);
  return m ? strip(m[1] ?? m[2] ?? '') : '';
}

/** Figures et galeries. */
function* figureImages(html) {
  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    const image = readTag(m[0]);
    if (!usable(image, MIN_FIGURE_WIDTH)) continue;
    const named = image.alt && !/\.(png|jpe?g)$/i.test(image.alt);
    const cap = named ? image.alt : captionAfter(html, m.index);
    yield [image.file, toImage(image, cap, MAP.test(`${image.file} ${cap}`))];
  }
}

export function extractImages(html) {
  const byFile = new Map();
  for (const source of [rowImages, figureImages]) for (const [file, image] of source(html)) if (!byFile.has(file)) byFile.set(file, image);
  return [...byFile.values()];
}

/** "Hall_of_Gods#Gruz_Mother" → page du boss ; "Grub#Rewards" → "Grub". */
export function pageFor(link) {
  const [page, fragment] = decodeURIComponent(link).split('#');
  return page === 'Hall_of_Gods' && fragment ? fragment : page;
}

export const isDisambiguation = html => html.length < 20_000 && /disambiguation/i.test(html);
