// Une fonction par type de vérification du catalogue (champ c.t).
// Ajouter un type = ajouter une entrée au registre : evaluate.mjs n'a pas à changer.
// ctx = { pd, items, rocks, statusOf, res, steam }
import { msg } from './message.mjs';
import { DONE, NA, PARTIAL, TODO, doneIf, progress } from './status.mjs';
import { isTroupeBanished, isZoteLost } from './world-rules.mjs';

const sceneId = c => `${c.s}|${c.i}`;
const HOUR = 3600;
const isNailsmithSpared = pd => pd.nailsmithSpared === true || pd.nailsmithSheo === true;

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
  // ----- Succès Steam : progression et choix lus dans la sauvegarde -----
  maskShards({ pd }, c) { return counted(((pd.maxHealthBase ?? 5) - 5) * 4 + (pd.heartPieces ?? 0), c.max); },
  vesselFragments({ pd }, c) { return counted(Math.floor((pd.MPReserveMax ?? 0) / 33) * 3 + (pd.vesselFragments ?? 0), c.max); },
  keenHunter({ res }) { return counted(res.huntersJournal.filter(([status]) => status !== TODO).length, res.huntersJournal.length); },
  trueHunter({ pd, res }) {
    if (pd.hasHuntersMark) return [DONE];
    const [status, detail] = counted(res.huntersJournal.filter(([s]) => s === DONE).length, res.huntersJournal.length);
    return status === DONE ? [PARTIAL, msg('detail.seeHunter')] : [status, detail];
  },
  mushroom({ pd }) { return counted(Math.max(0, Math.min(7, (pd.mrMushroomState ?? 0) - 1)), 7); },
  rivalry({ pd }) {
    if (pd.killedZote) return [DONE];
    if (isZoteLost(pd)) return [NA, msg('detail.newRunZoteLost')];
    return SPECIAL.zoteStatus({ pd });
  },
  greyPrince({ pd }) {
    if (pd.greyPrinceDefeated || pd.killedGreyPrince) return [DONE];
    return isZoteLost(pd) ? [NA, msg('detail.newRunZoteLost')] : [TODO];
  },
  neglect({ pd }) {
    if (pd.zoteDead) return [DONE];
    // Il ne meurt qu'à Vertchemin : une fois sauvé là, le laisser dans le Nid-profond ne le tue pas.
    return pd.zoteRescuedBuzzer ? [NA, msg('detail.newRunZoteSaved')] : [TODO];
  },
  purity({ pd }) {
    if (pd.nailsmithKilled) return [DONE];
    return isNailsmithSpared(pd) ? [NA, msg('detail.newRunSpared')] : [TODO, msg('detail.upgradeNail')];
  },
  happyCouple({ pd }) {
    if (pd.nailsmithConvoArt) return [DONE];
    if (pd.nailsmithKilled) return [NA, msg('detail.newRunKilled')];
    return isNailsmithSpared(pd) ? [PARTIAL, msg('detail.visitSheo')] : [TODO, msg('detail.upgradeNail')];
  },
  ritual({ pd }) {
    if (pd.killedNightmareGrimm) return [DONE];
    return isTroupeBanished(pd) ? [NA, msg('detail.newRunBanished')] : [TODO];
  },
  banishment({ pd }) {
    if (isTroupeBanished(pd)) return [DONE];
    return pd.killedNightmareGrimm ? [NA, msg('detail.newRunRitual')] : [TODO];
  },
  timeLimit({ pd }, c) { return (pd.playTime ?? 0) > c.h * HOUR ? [NA, msg('detail.newRunTime', { n: c.h })] : [TODO]; },
  steelSoul({ pd }) { return pd.permadeathMode === 1 ? [TODO] : [NA, msg('detail.newRunSteelSoul')]; },
  countPrefix({ pd }, c) {
    const n = c.keys.filter(key => pd[key] === true).length;
    return [progress(n, c.max), msg('detail.count', { n, max: c.max })];
  },
};

const counted = (n, max) => [progress(n, max), msg('detail.count', { n, max })];

// ---------- Succès Steam ----------
// Steam dit s'il est obtenu ; la sauvegarde dit où en est la partie (c.p), ou remplace Steam s'il est absent.
function steam(ctx, c, key) {
  if (ctx.steam?.has(c.a)) return [DONE];
  if (!c.p) return ctx.steam ? [TODO] : [NA, msg('detail.noSteam')];
  const result = runCheck(ctx, { k: key, c: c.p });
  if (!ctx.steam) return result;
  // Steam ne l'a pas compté : à faire. S'il est impossible sur cette partie, il reste faisable dans une autre (le détail le dit).
  const [, detail] = result;
  return detail ? [result[0] === PARTIAL ? PARTIAL : TODO, detail] : [TODO];
}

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
  steam,
};

export function runCheck(ctx, entry) { return CHECKS[entry.c.t]?.(ctx, entry.c, entry.k) ?? [TODO]; }
export const isKnownCheck = c => c.t in CHECKS && (c.t !== 'fn' || c.n in SPECIAL) && (c.t !== 'steam' || (typeof c.a === 'string' && (!c.p || isKnownCheck(c.p))));
