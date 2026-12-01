// Lecture séquentielle d'un tampon, avec les conventions de Unity.
export class BinaryReader {
  constructor(buffer, { offset = 0, littleEndian = true, base = 0 } = {}) {
    this.buffer = buffer;
    this.view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    this.offset = offset;
    this.littleEndian = littleEndian;
    this.base = base; // l'alignement se compte depuis le début de l'objet
  }

  #take(size) {
    const at = this.offset;
    this.offset += size;
    if (this.offset > this.buffer.length) throw new RangeError('données Unity tronquées');
    return at;
  }

  u8() { return this.view.getUint8(this.#take(1)); }
  i8() { return this.view.getInt8(this.#take(1)); }
  u16() { return this.view.getUint16(this.#take(2), this.littleEndian); }
  i16() { return this.view.getInt16(this.#take(2), this.littleEndian); }
  u32() { return this.view.getUint32(this.#take(4), this.littleEndian); }
  i32() { return this.view.getInt32(this.#take(4), this.littleEndian); }
  i64() { return this.view.getBigInt64(this.#take(8), this.littleEndian); }
  f32() { return this.view.getFloat32(this.#take(4), this.littleEndian); }
  f64() { return this.view.getFloat64(this.#take(8), this.littleEndian); }
  bytes(size) { const at = this.#take(size); return this.buffer.subarray(at, at + size); }
  skip(size) { this.#take(size); }
  align() { this.offset += (4 - ((this.offset - this.base) % 4)) % 4; }
  string() { const text = this.bytes(this.i32()).toString('utf8'); this.align(); return text; }
  cstring() {
    const end = this.buffer.indexOf(0, this.offset);
    const text = this.buffer.toString('utf8', this.offset, end);
    this.offset = end + 1;
    return text;
  }
}
