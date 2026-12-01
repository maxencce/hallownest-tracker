// Une fonction par type de vérification du catalogue (champ c.t).
// Ajouter un type = ajouter une entrée au registre : evaluate.mjs n'a pas à changer.
// ctx = { pd, items, rocks, statusOf }
import { msg } from './message.mjs';
import { DONE, NA, PARTIAL, TODO, doneIf, progress } from './status.mjs';
import { isTroupeBanished, isZoteLost } from './world-rules.mjs';

const sceneId = c => `${c.s}|${c.i}`;

// ---------- Cas particuliers (c.t = 'fn', c.n = nom) ----------
const SPECIAL = {
  kingsoul({ pd }) {
    const n = (pd.gotQueenFragment ? 1 : 0) + (pd.gotKingFragment ? 1 : 0);
    return [progress(n, 2), msg('detail.fragments', { n, max: 2 })];
  },
  tukEgg({ pd, items }, c) {
    return doneIf(pd.permadeathMode > 0 ? items.has(sceneId(c)) : pd.tukDungEgg);
  },
  millibelleGeo({ pd }) { return doneIf(pd.bankerTheft >= 1 && pd.bankerBalance <= 0); },
  zoteStatus({ pd }) {
    if (pd.zoteDead) return [DONE, msg('detail.routeNeglect')];
    if (pd.killedZote) return [DONE, msg('detail.routeRivalry')];
    if (!pd.zoteRescuedBuzzer) return [TODO, msg(pd.hasWalljump ? 'detail.zoteNotSaved' : 'detail.zoteGreenpath')];
    if (!pd.zoteRescuedDeepnest) return [TODO, msg('detail.zoteDeepnest')];
    return [TODO, msg('detail.zoteColosseum')];
  },
  nailsmithStatus({ pd }) {
    if (pd.nailsmithKilled) return [DONE, msg('detail.routePurity')];
    if (pd.nailsmithConvoArt) return [DONE, msg('detail.routeHappyCouple')];
    if (pd.nailsmithSpared) return [PARTIAL, msg('detail.visitSheo')];
    return [TODO, msg('detail.upgradeNail')];
  },
  countPrefix({ pd }, c) {
    const n = c.keys.filter(key => pd[key] === true).length;
    return [progress(n, c.max), msg('detail.count', { n, max: c.max })];
  },
};

// ---------- Journal du chasseur ----------
const ZOTE_ONLY = new Set(['GreyPrince', 'ZotelingBalloon', 'ZotelingHopper', 'ZotelingBuzzer']);

function journalBlocked(pd, name) {
  if (ZOTE_ONLY.has(name) && isZoteLost(pd)) return msg('detail.impossibleZote');
  if (!isTroupeBanished(pd)) return null;
  if (name === 'NightmareGrimm' || (name === 'FlameBearerLarge' && !pd.killedFlameBearerLarge)) return msg('detail.impossibleBanished');
  return null;
}

// Un palier supérieur de l'Idole du Vide valide les précédents.
const idolSurpassed = (pd, name) =>
  (name === 'VoidIdol_1' && (pd.killedVoidIdol_2 || pd.killedVoidIdol_3)) || (name === 'VoidIdol_2' && pd.killedVoidIdol_3);

function journal({ pd }, { n: name }) {
  if (name === 'ShadeJournal') return [DONE];
  const left = pd[`kills${name}`];
  if (left === undefined) return [NA];
  const blocked = journalBlocked(pd, name);
  if (blocked) return [NA, blocked];
  if (idolSurpassed(pd, name) || left === 0) return [DONE];
  if (pd[`killed${name}`]) return [PARTIAL, msg('detail.killsLeft', { n: left })];
  return [TODO, msg('detail.neverMet')];
}

// ---------- Registre ----------
const CHECKS = {
  pd({ pd }, c) {
    if (!(c.f in pd)) return [NA];
    if (c.f.endsWith('_unbreakable') && !pd[c.f] && isTroupeBanished(pd)) return [NA, msg('detail.impossibleBanished')];
    return doneIf(pd[c.f] === true);
  },
  item({ pd, items }, c, key) {
    if (items.has(sceneId(c))) return [DONE];
    if (key === 'grimmTentSecretRoom' && pd.grimmChildLevel >= 4) return [NA, msg('detail.missedRitual')];
    return [TODO];
  },
  rock: ({ rocks }, c) => doneIf(rocks.get(sceneId(c)) === 0),
  gte: ({ pd }, c) => (pd[c.f] === undefined ? [NA] : doneIf(pd[c.f] >= c.v)),
  eq0: ({ pd }, c) => (pd[c.f] === undefined ? [NA] : doneIf(pd[c.f] === 0)),
  any: ({ pd }, c) => doneIf(c.f.some(field => pd[field] === true)),
  count({ pd }, c) {
    const n = Math.max(0, pd[c.f] ?? 0);
    return [progress(n, c.max), msg('detail.count', { n, max: c.max })];
  },
  obj({ pd }, c) {
    const state = pd[c.f];
    if (!state) return [NA];
    if (state[c.p] === true) return [DONE];
    return c.base && state[c.base] ? [PARTIAL, msg('detail.unlocked')] : [TODO];
  },
  journal,
  same: ({ statusOf }, c) => statusOf[c.ref] ?? [TODO],
  fn: (ctx, c) => SPECIAL[c.n]?.(ctx, c) ?? [TODO],
};

export function runCheck(ctx, entry) { return CHECKS[entry.c.t]?.(ctx, entry.c, entry.k) ?? [TODO]; }
export const isKnownCheck = c => c.t in CHECKS && (c.t !== 'fn' || c.n in SPECIAL);
