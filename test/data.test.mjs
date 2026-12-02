import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { CatalogStore } from '../src/catalog/catalog-store.mjs';
import { abilityIds } from '../src/tracker/abilities.mjs';
import { isKnownCheck } from '../src/tracker/checks.mjs';
import { hardRequirementNames, isKnownRequirement } from '../src/tracker/requirements.mjs';
import { ROOT, dataDir } from './helpers.mjs';

const store = new CatalogStore(dataDir); // échoue si un texte cite un terme absent du glossaire
const { catalog } = store;
const sections = Object.entries(catalog.sections);

test('le 112 % vaut bien 112', () => {
  const names = catalog.groups.find(g => g.id === 'p112').sections;
  const pieces = { maskShards: 4, vesselFragments: 3 };
  const total = names.reduce((sum, n) => sum + (pieces[n] ? catalog.sections[n].entries.length / pieces[n] : catalog.sections[n].entries.length * catalog.sections[n].pct), 0);
  assert.equal(total, 112);
});

test('chaque section appartient à un seul groupe et ses clés sont uniques', () => {
  const grouped = catalog.groups.flatMap(g => g.sections);
  assert.deepEqual([...grouped].sort(), sections.map(([name]) => name).sort());
  for (const [name, { entries }] of sections) assert.equal(new Set(entries.map(e => e.k)).size, entries.length, name);
});

test('types de vérification et prérequis sont tous connus du code', () => {
  for (const [name, { entries }] of sections) for (const e of entries) {
    assert.ok(isKnownCheck(e.c), `${name}.${e.k} : ${JSON.stringify(e.c)}`);
    for (const r of e.r ?? []) assert.ok(isKnownRequirement(r.split(':')[0]), `${name}.${e.k} : ${r}`);
  }
});

for (const lang of store.languages) {
  test(`traduction « ${lang} » : complète, sans texte vide ni clé en trop`, () => {
    const { entries, ui } = store.locale(lang);
    for (const [name, section] of sections) {
      assert.deepEqual(Object.keys(entries[name]).sort(), section.entries.map(e => e.k).sort(), name);
      for (const [key, [title, hint]] of Object.entries(entries[name])) assert.ok(title && hint, `${name}.${key}`);
      assert.ok(ui[`section.${name}`], name);
    }
    for (const g of catalog.groups) assert.ok(ui[`group.${g.id}`], g.id);
    for (const r of hardRequirementNames) assert.ok(ui[`req.${r}`], r);
    for (const a of abilityIds) assert.ok(ui[`ability.where.${a}`], a);
  });

  test(`traduction « ${lang} » : mêmes messages et paramètres que la référence`, () => {
    const reference = store.locale('en').ui, { ui } = store.locale(lang);
    assert.deepEqual(Object.keys(ui).sort(), Object.keys(reference).sort());
    const params = text => [...JSON.stringify(text).matchAll(/\{([a-z]\w*)\}/g)].map(m => m[1]);
    for (const key of Object.keys(reference)) assert.deepEqual([...new Set(params(ui[key]))].sort(), [...new Set(params(reference[key]))].sort(), key);
  });
}

test('chaque message utilisé dans le code existe', () => {
  const { ui } = store.locale('en');
  for (const dir of ['src', 'public/js']) {
    for (const file of fs.readdirSync(path.join(ROOT, dir), { recursive: true }).filter(f => /\.m?js$/.test(f))) {
      const code = fs.readFileSync(path.join(ROOT, dir, file), 'utf8');
      for (const [, key] of code.matchAll(/'((?:detail|tip|trip|next|then|blocked|stat|essence|map|toast|error|live|ago|completion|abilities|grid|game|mark|status|map|filter|search|zone|sheet|stats|tabs|story)\.[a-zA-Z.]+)'/g)) assert.ok(key in ui, `${file} : ${key}`);
    }
  }
});
