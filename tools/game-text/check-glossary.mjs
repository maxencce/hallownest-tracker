// Compare data/glossary.json aux textes du jeu extraits par dump.py.
// Une différence d'article, de casse ou de ponctuation est tolérée (« Le Collectionneur » / « Collectionneur »).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KEY = Buffer.from('UKu52ePUBwetZ9wNX88o54dnfKRu0T1l');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ENTRY = /<entry name="([^"]+)">([\s\S]*?)<\/entry>/g;

const decrypt = text => {
  const decipher = crypto.createDecipheriv('aes-256-ecb', KEY, null);
  return Buffer.concat([decipher.update(Buffer.from(text, 'base64')), decipher.final()]).toString('utf8');
};
const unescapeXml = s => s.replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(+n)).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const words = s => s.replace(/<[^>]+>/g, ' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

const dump = process.argv[2];
if (!dump) { console.error('Usage : check-glossary.mjs <dump.json>'); process.exit(2); }

const sheets = {};
for (const [name, text] of Object.entries(JSON.parse(fs.readFileSync(dump, 'utf8')))) {
  const entries = {};
  for (const [, key, value] of decrypt(text).matchAll(ENTRY)) entries[key] = unescapeXml(unescapeXml(value));
  sheets[name] = entries;
}

const glossary = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'glossary.json'), 'utf8'));
let problems = 0;
for (const [id, { src, ...names }] of Object.entries(glossary)) {
  if (!src) continue;
  const [sheet, key] = src.split('/');
  for (const [lang, name] of Object.entries(names)) {
    const official = sheets[`${lang.toUpperCase()}_${sheet}`]?.[key];
    if (official === undefined) { console.log(`absent du jeu : ${id} (${lang}) ${src}`); problems++; continue; }
    const known = new Set(words(official));
    if (known.size && !words(name).some(w => known.has(w) || [...known].some(k => k.startsWith(w) || w.startsWith(k)))) {
      console.log(`différent : ${id} (${lang}) « ${name} » ≠ « ${official} »`);
      problems++;
    }
  }
}
console.log(problems ? `${problems} différence(s)` : `${Object.keys(glossary).length} termes vérifiés`);
process.exit(problems ? 1 : 0);
