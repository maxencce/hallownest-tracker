// Fichier .assets de Unity : liste des objets et des fichiers liés. Formats 19 à 22 (Unity 2019 à 6).
import fs from 'node:fs';
import { BinaryReader } from './binary-reader.mjs';
import { readObject, treesFor } from './type-tree.mjs';

const MIN_FORMAT = 19, LARGE_FILE_FORMAT = 22;
const MONO_BEHAVIOUR = 114;
const NODE_SIZE = 32; // description de structure, quand le fichier en contient
const MAX_FILE_BYTES = 512 * 1024 * 1024;

export class SerializedFile {
  #buffer; #trees;

  constructor(file) {
    if (fs.statSync(file).size > MAX_FILE_BYTES) throw new Error('fichier du jeu trop volumineux');
    this.#buffer = fs.readFileSync(file);
    this.objects = new Map(); // identifiant → { classId, start, size }
    this.externals = [];
    this.#parse();
    this.#trees = treesFor(this.unityVersion);
  }

  raw(id) {
    const { start, size } = this.objects.get(id);
    return this.#buffer.subarray(start, start + size);
  }

  read(id, className) { return readObject(this.raw(id), this.#trees[className]); }

  /** Nom d'un objet nommé, sans tout décoder. */
  name(id) { return new BinaryReader(this.raw(id)).string(); }

  idsOf(classId) { return [...this.objects].filter(([, o]) => o.classId === classId).map(([id]) => id); }

  #parse() {
    const r = new BinaryReader(this.#buffer, { littleEndian: false });
    r.skip(8);
    const format = r.u32();
    if (format < MIN_FORMAT || format > LARGE_FILE_FORMAT) throw new Error(`format de fichier Unity non pris en charge : ${format}`);
    let dataOffset = r.u32();
    const bigEndian = r.u8() !== 0;
    r.skip(3);
    if (format >= LARGE_FILE_FORMAT) {
      r.skip(4 + 8);
      dataOffset = Number(r.i64());
      r.skip(8);
    }
    r.littleEndian = !bigEndian;
    this.unityVersion = r.cstring();
    r.skip(4);
    const types = this.#readTypes(r, format, r.u8() !== 0);
    this.#readObjects(r, format, dataOffset, types);
    this.#readExternals(r);
  }

  #readTypes(r, format, hasTrees) {
    return Array.from({ length: r.i32() }, () => {
      const classId = r.i32();
      r.skip(1);
      const scriptIndex = r.i16();
      if (classId === MONO_BEHAVIOUR || scriptIndex >= 0) r.skip(16);
      r.skip(16);
      if (hasTrees) {
        const nodes = r.i32(), strings = r.i32();
        r.skip(nodes * NODE_SIZE + strings);
        if (format >= 21) r.skip(r.i32() * 4);
      }
      return classId;
    });
  }

  #readObjects(r, format, dataOffset, types) {
    for (let n = r.i32(); n > 0; n--) {
      r.align();
      const id = r.i64();
      const start = dataOffset + (format >= LARGE_FILE_FORMAT ? Number(r.i64()) : r.u32());
      const size = r.u32();
      this.objects.set(id, { classId: types[r.i32()], start, size });
    }
  }

  #readExternals(r) {
    for (let n = r.i32(); n > 0; n--) { r.skip(4); r.align(); r.skip(8); } // scripts
    this.externals = Array.from({ length: r.i32() }, () => {
      r.cstring();
      r.skip(16 + 4);
      return r.cstring();
    });
  }
}
