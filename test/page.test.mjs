// Modules de la page qui ne touchent pas au document.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Catalog } from '../public/js/catalog.js';
import { I18n } from '../public/js/i18n.js';
import { completionMarks } from '../public/js/marks.js';
import { ZONES, ZoneIndex, zoneOfGame } from '../public/js/zones.js';
import { CatalogStore } from '../src/catalog/catalog-store.mjs';
import { evaluate } from '../src/tracker/evaluate.mjs';
import { dataDir, emptySave } from './helpers.mjs';

const store = new CatalogStore(dataDir);
const catalog = new Catalog(store.catalog);

test('il y a toujours 112 âmes', () => {
  for (const pd of [{}, { slyShellFrag1: true, hasDash: true }]) {
    const marks = completionMarks(catalog, evaluate(emptySave(pd), store.catalog)).flat();
    assert.equal(marks.length, 112);
    assert.equal(marks.filter(m => m.status === 'done').length, pd.hasDash ? 2 : 0);
  }
});

for (const lang of store.languages) {
  test(`chaque élément du 112 % a une zone (${lang})`, () => {
    const zones = new ZoneIndex(new I18n(store.locale(lang)), catalog);
    const without = catalog.groups.find(g => g.id === 'p112').sections.flatMap(s => catalog.entries(s).filter(e => !zones.of(s, e.k).length).map(e => `${s}.${e.k}`));
    assert.deepEqual(without, []);
    assert.deepEqual(zones.of('grubs', 'grub29'), ['GARDENS']);
    assert.deepEqual(zones.of('charms', 'gotCharm_1'), ['DIRTMOUTH']);
    assert.ok(zones.of('huntersJournal', 'Crawler').length > 1);
  });
}

test('les zones sont les mêmes dans toutes les langues', () => {
  const [a, b] = store.languages.map(lang => new ZoneIndex(new I18n(store.locale(lang)), catalog));
  for (const group of catalog.groups) for (const s of group.sections) for (const e of catalog.entries(s)) assert.deepEqual([...a.of(s, e.k)].sort(), [...b.of(s, e.k)].sort(), `${s}.${e.k}`);
});

test('la zone de la sauvegarde mène à une zone du tracker', () => {
  assert.equal(zoneOfGame('GREEN_PATH'), 'GREENPATH');
  assert.equal(zoneOfGame('NONE'), null);
  assert.ok(ZONES.includes(zoneOfGame('GODS_GLORY')));
});
