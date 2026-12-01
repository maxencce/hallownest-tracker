import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extractImages, pageFor } from '../src/wiki/parser.mjs';
import { rankImages } from '../src/wiki/rank.mjs';
import { WikiService } from '../src/wiki/wiki-service.mjs';

const CDN = '//cdn.wikimg.net/en/hkwiki/images';
const tag = (file, alt, width = 900, host = CDN) => `<img alt="${alt}" src="${host}/thumb/a/ab/${file}/200px-${file}" data-file-width="${width}">`;

test('prend l’image d’origine et ignore petites images et hôtes inconnus', () => {
  const images = extractImages(tag('Map.png', 'Lieu') + tag('Icon.png', 'Petit', 50) + tag('Evil.png', 'x', 900, '//evil.example'));
  assert.deepEqual(images.map(i => i.src), ['https://cdn.wikimg.net/en/hkwiki/images/a/ab/Map.png']);
});

test('classe d’abord l’image de la bonne zone', () => {
  const images = [{ cap: 'Deepnest Nosk', map: true }, { cap: 'Hive mask shard', map: true }];
  assert.equal(rankImages({ name: 'Mask Shard #15', hint: 'The Hive: cracked wall.', link: 'Mask_Shard' }, images)[0].cap, 'Hive mask shard');
});

test('suit la page du boss depuis la salle des dieux', () => {
  assert.equal(pageFor('Hall_of_Gods#Gruz_Mother'), 'Gruz_Mother');
  assert.equal(pageFor('Grub#Rewards'), 'Grub');
});

test('relit la page du bon jeu quand le wiki renvoie une homonymie', async () => {
  const asked = [];
  const fetchPage = async page => {
    asked.push(page);
    return { html: page.endsWith('_(Hollow_Knight)') ? tag('Map.png', 'Lieu') : 'disambiguation' };
  };
  const service = new WikiService({ cache: { get: () => null, set: () => {} }, fetchPage });
  assert.equal((await service.imagesFor({ name: 'a', hint: 'b', link: 'Mask_Shard' })).length, 1);
  assert.deepEqual(asked, ['Mask_Shard', 'Mask_Shard_(Hollow_Knight)']);
});
