// Lecteur du format KeyValues binaire de Steam (appcache/stats/*.bin).
const NESTED = 0, STRING = 1, INT32 = 2, FLOAT32 = 3, UINT64 = 7, END = 8, END_ALT = 11;
const MAX_DEPTH = 32;

/** Objet JavaScript équivalent. Lève une erreur si le fichier est tronqué ou d'un type inconnu. */
export function parseKeyValues(buffer) {
  let at = 0;
  const need = n => { if (at + n > buffer.length) throw new Error('KeyValues tronqué'); };
  const text = () => {
    const end = buffer.indexOf(0, at);
    if (end < 0) throw new Error('KeyValues tronqué');
    const value = buffer.toString('utf8', at, end);
    at = end + 1;
    return value;
  };
  const object = depth => {
    if (depth > MAX_DEPTH) throw new Error('KeyValues trop imbriqué');
    const out = Object.create(null);
    while (at < buffer.length) {
      const type = buffer[at++];
      if (type === END || type === END_ALT) return out;
      const key = text();
      if (type === NESTED) out[key] = object(depth + 1);
      else if (type === STRING) out[key] = text();
      else if (type === INT32) { need(4); out[key] = buffer.readInt32LE(at); at += 4; }
      else if (type === FLOAT32) { need(4); out[key] = buffer.readFloatLE(at); at += 4; }
      else if (type === UINT64) { need(8); out[key] = buffer.readBigUInt64LE(at); at += 8; }
      else throw new Error(`KeyValues : type ${type} inconnu`);
    }
    if (depth > 0) throw new Error('KeyValues tronqué');
    return out;
  };
  return object(0);
}
