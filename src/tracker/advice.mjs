// Prochain objectif conseillé, suite, éléments bloqués et conseils de ressources.
import { completionSections } from './completion.mjs';
import { entryRef, msg } from './message.mjs';
import { geoCost, missingRequirements } from './requirements.mjs';
import { DONE, NA, PARTIAL } from './status.mjs';

const DEFAULT_TIER = 3;
const MAX_THEN = 7;
const TRIP_NPCS = new Set(['sly', 'salubra', 'iselda', 'legeater', 'seer', 'grubfather', 'nailsmith']);

// Pénalité selon ce qu'il reste à accumuler : plus c'est long, plus l'objectif recule.
const PENALTY = {
  geo: deficit => Math.min(25, 4 + deficit / 150),
  essence: deficit => Math.min(30, 5 + deficit / 60),
  grubs: deficit => Math.min(30, 4 + deficit * 1.5),
  ore: deficit => 12 * deficit,
};

function score(entry, status, soft) {
  let value = (entry.t ?? DEFAULT_TIER) * 10;
  for (const s of soft) value += PENALTY[s.kind](s.need - s.have);
  if (status === PARTIAL) value -= 3;
  return Math.round(value);
}

function classify(pd, catalog, res) {
  const ready = [], blocked = [];
  for (const sk of completionSections(catalog)) {
    catalog.sections[sk].entries.forEach((entry, i) => {
      const [status, det = null] = res[sk][i];
      if (status === DONE || status === NA) return;
      const { hard, soft } = missingRequirements(pd, entry.r);
      const item = { sk, k: entry.k, tier: entry.t ?? DEFAULT_TIER, det };
      if (hard.length) blocked.push({ ...item, why: hard });
      else ready.push({ ...item, npc: entry.npc, cost: geoCost(entry), score: score(entry, status, soft), need: soft });
    });
  }
  return { ready, blocked };
}

/** Ce qu'on peut acheter avec le Geo en poche, du moins cher au plus cher. */
function affordable(list, geo) {
  let budget = geo;
  return [...list].sort((a, b) => a.cost - b.cost).filter(r => {
    if (r.cost > budget) return false;
    budget -= r.cost;
    return true;
  });
}

/** Regroupe les achats et récompenses d'un même PNJ en un seul passage. */
function groupTrips(ready, geo) {
  const byNpc = new Map();
  for (const r of ready) {
    if (!TRIP_NPCS.has(r.npc) || r.need.some(n => n.kind !== 'geo')) continue; // pas encore éligible
    if (!byNpc.has(r.npc)) byNpc.set(r.npc, []);
    byNpc.get(r.npc).push(r);
  }
  const trips = [];
  for (const [npc, list] of byNpc) {
    const buy = affordable(list, geo);
    if (buy.length < 2) continue;
    const total = buy.reduce((sum, r) => sum + r.cost, 0);
    trips.push({
      trip: true, npc, icon: `npc_${npc}`, items: buy.map(({ sk, k, cost }) => ({ sk, k, cost })),
      det: total ? msg('trip.total', { total, geo }) : msg('trip.free'),
      need: [], score: 6 - Math.min(5, buy.length) + (total ? 2 : 0), tier: 1,
    });
  }
  return trips;
}

function oreTip(pd, catalog, res, ready) {
  const nail = ready.find(r => r.sk === 'nailUpgrades' && r.need.some(n => n.kind === 'ore'));
  if (!nail) return null;
  const sources = catalog.sections.essentialsCollectibles.entries
    .filter((e, i) => e.k.startsWith('paleOre') && res.essentialsCollectibles[i][0] !== DONE)
    .map(e => entryRef('essentialsCollectibles', e.k));
  return msg('tip.ore', { have: pd.ore ?? 0, need: nail.need.find(n => n.kind === 'ore').need, nail: entryRef(nail.sk, nail.k), sources });
}

function resourceTips(pd, catalog, res, stats, ready) {
  const tips = [oreTip(pd, catalog, res, ready)];
  const needs = kind => ready.flatMap(r => r.need.filter(n => n.kind === kind).map(n => n.need));
  if (stats.relics.geo > 0 && Math.max(0, ...needs('geo')) > stats.geo) tips.push(msg('tip.relics', { geo: stats.relics.geo }));
  if (stats.shadeGeo > 0) tips.push(msg('tip.shade', { geo: stats.shadeGeo }));
  if (stats.bank > 0) tips.push(msg('tip.bank', { geo: stats.bank }));
  const essence = needs('essence');
  if (essence.length) tips.push(msg('tip.essence', { have: stats.essence, need: Math.min(...essence) }));
  const grubs = pd.grubsCollected ?? 0, rewards = pd.grubRewards ?? 0;
  if (grubs > rewards) tips.push(msg('tip.grubs', { grubs, n: rewards }));
  return tips.filter(Boolean);
}

export function advise(pd, catalog, res, stats) {
  const { ready, blocked } = classify(pd, catalog, res);
  const trips = groupTrips(ready, pd.geo ?? 0);
  const inTrip = new Set(trips.flatMap(t => t.items.map(i => i.k)));
  const ordered = [...trips, ...ready.filter(r => !inTrip.has(r.k))].sort((a, b) => a.score - b.score || a.tier - b.tier);
  return {
    next: ordered[0] ?? null, then: ordered.slice(1, 1 + MAX_THEN), blocked,
    tips: resourceTips(pd, catalog, res, stats, ready), readyCount: ready.length,
  };
}
