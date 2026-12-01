// Extrait les icônes du tracker depuis les fichiers du jeu. Lecture seule sur le jeu.
import fs from 'node:fs';
import path from 'node:path';
import { shrink, trim } from './image.mjs';
import { encodePng } from './png.mjs';
import { BinaryReader } from './unity/binary-reader.mjs';
import { SerializedFile } from './unity/serialized-file.mjs';
import { renderSprite } from './unity/sprite.mjs';
import { Texture } from './unity/texture.mjs';

const NAMED = JSON.parse(fs.readFileSync(new URL('./icon-sources.json', import.meta.url), 'utf8')); // icône → sprite
const CLASS = { sprite: 213, behaviour: 114 };
const SIZE = { named: 96, charms: 80, journal: 96 };
const SCRIPT_POINTER = 16, SCRIPT_NAME = 28; // début commun à tous les MonoBehaviour
const JOURNAL_HEADER = 24;

/** Accès aux objets utiles de resources.assets, avec cache. */
class GameAssets {
  #dir; #file; #others = new Map(); #atlases = new Map(); #textures = new Map();

  constructor(dataDir) {
    this.#dir = dataDir;
    this.#file = new SerializedFile(path.join(dataDir, 'resources.assets'));
  }

  sprite(id) { return this.#file.read(id, 'Sprite'); }
  atlas(id) { return this.#cached(this.#atlases, id, () => this.#file.read(id, 'SpriteAtlas')); }
  texture(id) { return this.#cached(this.#textures, id, () => new Texture(this.#file.read(id, 'Texture2D'), this.#dir)); }

  spritesByName() {
    const byName = new Map();
    for (const id of this.#file.idsOf(CLASS.sprite)) {
      const name = this.#file.name(id);
      if (!byName.has(name)) byName.set(name, id);
    }
    return byName;
  }

  has(id) { return this.#file.objects.has(id); }

  /** Objets de script : [nom de classe, données après l'en-tête]. */
  * behaviours() {
    for (const id of this.#file.idsOf(CLASS.behaviour)) {
      const raw = this.#file.raw(id);
      const reader = new BinaryReader(raw, { offset: SCRIPT_POINTER });
      const className = this.#scriptName(reader.i32(), reader.i64());
      if (!className) continue;
      reader.offset = SCRIPT_NAME;
      reader.string();
      yield [className, reader];
    }
  }

  #scriptName(fileIndex, id) {
    return this.#cached(this.#others, `${fileIndex}:${id}`, () => {
      const file = fileIndex === 0 ? this.#file : this.#external(fileIndex);
      return file?.objects.has(id) ? file.read(id, 'MonoScript').m_ClassName : null;
    });
  }

  #external(index) {
    return this.#cached(this.#others, `fichier ${index}`, () => {
      const file = path.join(this.#dir, path.basename(this.#file.externals[index - 1] ?? ''));
      return fs.existsSync(file) && fs.statSync(file).isFile() ? new SerializedFile(file) : null;
    });
  }

  #cached(map, key, create) {
    if (!map.has(key)) map.set(key, create());
    return map.get(key);
  }
}

const localPointer = reader => { const file = reader.i32(), id = reader.i64(); return file === 0 ? id : 0n; };

function* namedIcons(assets) {
  const byName = assets.spritesByName();
  for (const [icon, sprite] of Object.entries(NAMED)) yield [icon, byName.get(sprite), SIZE.named];
}

function* charmIcons(reader) {
  const count = reader.i32();
  for (let i = 0; i < count; i++) {
    const id = localPointer(reader);
    if (i > 0) yield [`charms/${i}`, id, SIZE.charms];
  }
}

function* journalIcon(reader) {
  reader.skip(JOURNAL_HEADER);
  const key = reader.string();
  reader.string();
  if (/^\w+$/.test(key)) yield [`journal/${key}`, localPointer(reader), SIZE.journal];
}

const SCRIPTED = { CharmIconList: charmIcons, JournalEntryStats: journalIcon };

function* allIcons(assets) {
  yield* namedIcons(assets);
  const seen = new Set();
  for (const [className, reader] of assets.behaviours()) {
    if (!SCRIPTED[className] || (className === 'CharmIconList' && seen.has(className))) continue;
    seen.add(className);
    yield* SCRIPTED[className](reader);
  }
}

/** Écrit les icônes dans outDir. Une icône illisible est ignorée : la page affiche alors un symbole neutre. */
export function extractIcons(dataDir, outDir) {
  const assets = new GameAssets(dataDir);
  const done = new Set(), failed = [];
  for (const [icon, id, size] of allIcons(assets)) {
    try {
      if (!id || !assets.has(id)) continue;
      const file = path.join(outDir, `${icon}.png`);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, encodePng(shrink(trim(renderSprite(assets, id)), size)));
      done.add(icon);
    } catch (error) { failed.push(`${icon} : ${error.message}`); }
  }
  return { count: done.size, failed };
}
