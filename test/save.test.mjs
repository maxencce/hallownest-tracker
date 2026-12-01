import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeSave } from '../src/save/decode.mjs';
import { encodeSave } from './helpers.mjs';

test('décode une sauvegarde, quelle que soit la taille du préfixe', () => {
  for (const padding of [0, 10, 200, 20_000]) {
    const save = { playerData: { geo: 42, note: 'é'.repeat(padding) } };
    assert.deepEqual(decodeSave(encodeSave(save)), save);
  }
});

test('refuse un fichier abîmé', () => {
  assert.throws(() => decodeSave(Buffer.from('pas une sauvegarde')));
  assert.throws(() => decodeSave(encodeSave({ a: 1 }).subarray(0, 40)));
});
