// Décode un objet Unity à partir de la description de sa structure : [type, nom, aligné, enfants].
// Le jeu est livré sans ces descriptions : type-trees.json contient celles des quelques classes utiles.
import fs from 'node:fs';
import { BinaryReader } from './binary-reader.mjs';

const TREES = JSON.parse(fs.readFileSync(new URL('./type-trees.json', import.meta.url), 'utf8'));

const PRIMITIVES = {
  bool: r => r.u8() !== 0, char: r => r.u8(), UInt8: r => r.u8(), SInt8: r => r.i8(),
  'unsigned short': r => r.u16(), UInt16: r => r.u16(), short: r => r.i16(), SInt16: r => r.i16(),
  'unsigned int': r => r.u32(), UInt32: r => r.u32(), int: r => r.i32(), SInt32: r => r.i32(),
  SInt64: r => r.i64(), 'long long': r => r.i64(), UInt64: r => r.i64(), 'unsigned long long': r => r.i64(),
  float: r => r.f32(), double: r => r.f64(),
};
const BYTE_TYPES = new Set(['char', 'UInt8', 'SInt8']);

function readArray(reader, [, , aligned, [, item]]) {
  const size = reader.i32();
  const value = BYTE_TYPES.has(item[0]) ? reader.bytes(size) : Array.from({ length: size }, () => readNode(reader, item));
  if (aligned) reader.align();
  return value;
}

function readNode(reader, [type, , aligned, children]) {
  let value;
  if (!children) {
    const read = PRIMITIVES[type];
    if (!read) throw new Error(`type Unity inconnu : ${type}`);
    value = read(reader);
  } else if (type === 'string') {
    value = readArray(reader, children[0]).toString('utf8');
  } else if (children[0][0] === 'Array') {
    value = readArray(reader, children[0]);
  } else if (type === 'TypelessData') {
    value = reader.bytes(reader.i32());
  } else {
    value = Object.fromEntries(children.map(child => [child[1], readNode(reader, child)]));
  }
  if (aligned) reader.align();
  return value;
}

/** Descriptions de la version de Unity la plus proche, sans dépasser celle du jeu. */
export function treesFor(unityVersion) {
  const number = v => v.split('.').slice(0, 2).reduce((n, part) => n * 1000 + parseInt(part, 10), 0);
  const wanted = number(unityVersion);
  const best = Object.keys(TREES).filter(v => number(v) <= wanted).sort((a, b) => number(b) - number(a))[0];
  if (!best) throw new Error(`version de Unity non prise en charge : ${unityVersion}`);
  return TREES[best];
}

export const readObject = (buffer, tree) => readNode(new BinaryReader(buffer), tree);
