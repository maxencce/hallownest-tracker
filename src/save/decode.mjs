// Format de sauvegarde Hollow Knight : en-tête BinaryFormatter C#, puis base64, puis AES-256-ECB.
// La clé est celle, publique, que le jeu embarque : elle masque le fichier mais ne protège rien de secret.
import crypto from 'node:crypto';

const KEY = Buffer.from('UKu52ePUBwetZ9wNX88o54dnfKRu0T1l');
const HEADER_LENGTH = 22;
const MAX_VARINT_BYTES = 5;

/** Nombre d'octets du préfixe de longueur (entier 7 bits) au début du tampon. */
function lengthPrefixSize(buffer) {
  let size = 0;
  while (size < MAX_VARINT_BYTES) {
    size++;
    if (!(buffer[size - 1] & 0x80)) break;
  }
  return size;
}

export function decodeSave(buffer) {
  const body = buffer.subarray(HEADER_LENGTH, buffer.length - 1); // le dernier octet (0x0B) ferme l'en-tête
  const base64 = body.subarray(lengthPrefixSize(body)).toString('latin1');
  const decipher = crypto.createDecipheriv('aes-256-ecb', KEY, null);
  const json = Buffer.concat([decipher.update(Buffer.from(base64, 'base64')), decipher.final()]).toString('utf8');
  return JSON.parse(json);
}
