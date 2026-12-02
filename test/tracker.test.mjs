import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluate } from '../src/tracker/evaluate.mjs';
import { emptySave, readData } from './helpers.mjs';

const catalog = readData('catalog.json');
const run = (pd, scene) => evaluate(emptySave(pd, scene), catalog);
const statusOf = (result, section, key) => result.res[section][catalog.sections[section].entries.findIndex(e => e.k === key)];

test('une partie vide vaut 0 % et propose un objectif', () => {
  const result = run({});
  assert.equal(result.stats.pct, 0);
  assert.ok(result.advice.next);
});

test('un fichier sans données de joueur est refusé', () => {
  assert.throws(() => evaluate({}, catalog), /non reconnue/);
});

test('seuls les masques complets comptent', () => {
  const shards = ['slyShellFrag1', 'slyShellFrag2', 'slyShellFrag3', 'slyShellFrag4'];
  const pd = Object.fromEntries(shards.slice(0, 3).map(k => [k, true]));
  assert.equal(run(pd).sectionPct.maskShards[0], 0);
  assert.equal(run({ ...pd, slyShellFrag4: true }).sectionPct.maskShards[0], 1);
});

test('un prérequis manquant bloque l’objectif et dit pourquoi', () => {
  const blocked = run({ collectorDefeated: false }).advice.blocked.find(b => b.k === 'collectorDefeated');
  assert.deepEqual(blocked.why, [{ m: 'req.lovekey' }]);
  const after = run({ collectorDefeated: false, hasLoveKey: true }).advice.blocked.find(b => b.k === 'collectorDefeated');
  assert.equal(after, undefined);
});

test('les achats chez un même PNJ sont regroupés dans la limite du Geo', () => {
  const pd = { geo: 700, gotCharm_1: false, gotCharm_4: false, slyShellFrag1: false };
  const { next, then } = run(pd).advice;
  const trip = [next, ...then].find(g => g.trip && g.npc === 'sly');
  assert.ok(trip.items.length >= 2);
  assert.ok(trip.items.reduce((sum, i) => sum + i.cost, 0) <= 700);
});

test('les choix irréversibles rendent des éléments impossibles', () => {
  const result = run({ destroyedNightmareLantern: true, killsNightmareGrimm: 1, fragileGreed_unbreakable: false });
  assert.equal(statusOf(result, 'huntersJournalOptional', 'NightmareGrimm')[0], 'na');
  assert.equal(statusOf(result, 'items', 'fragileGreed_unbreakable')[0], 'na');
});

test('après le 112 %, le conseil passe aux fins du jeu', () => {
  const story = run({ killedHollowKnight: true, gotQueenFragment: true, gotKingFragment: true, gotShadeCharm: false, killedFinalBoss: false }).advice;
  assert.ok(![...story.blocked].some(b => b.k === 'gotShadeCharm'), 'l’Âme-royale suffit au Cœur du vide');
  assert.deepEqual(story.blocked.find(b => b.k === 'killedFinalBoss').why, [{ m: 'req.voidheart' }, { m: 'req.awoken' }]);
  const status = key => statusOf(run({ gotShadeCharm: true, bossDoorStateTier5: { unlocked: true, completed: false } }), 'endings', key)[0];
  assert.deepEqual([status('gotShadeCharm'), status('pantheonHallownest')], ['done', 'partial']);
});

test('le plan Essence additionne les sources accessibles', () => {
  const { essence } = run({ dreamOrbs: 100, hasDreamNail: true });
  assert.equal(essence.projected, 100 + essence.available);
  assert.equal(essence.next.need, 200);
  assert.equal(essence.rewards[0].ready, true);
});
