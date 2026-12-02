// Prérequis. « Durs » : capacité, clé ou étape. « Souples » : ressource à accumuler.
import { msg, term } from './message.mjs';

const HARD = {
  dash: pd => pd.hasDash,
  claw: pd => pd.hasWalljump,
  cdash: pd => pd.hasSuperDash,
  wings: pd => pd.hasDoubleJump,
  tear: pd => pd.hasAcidArmour,
  shade: pd => pd.hasShadowDash,
  kingsbrand: pd => pd.hasKingsBrand,
  lantern: pd => pd.hasLantern,
  dive: pd => pd.quakeLevel >= 1,
  fireball: pd => pd.fireballLevel >= 1,
  wraiths: pd => pd.screamLevel >= 1,
  dreamnail: pd => pd.hasDreamNail,
  awoken: pd => pd.dreamNailUpgraded,
  slykey: pd => pd.hasSlykey || pd.gaveSlykey,
  elegantkey: pd => pd.hasWhiteKey || pd.usedWhiteKey,
  lovekey: pd => pd.hasLoveKey || pd.openedLoveDoor,
  allArts: pd => pd.hasDashSlash && pd.hasUpwardSlash && pd.hasCyclone,
  waterways: pd => pd.quakeLevel >= 1 || pd.openedWaterwaysManhole,
  grimmchild: pd => pd.gotCharm_40,
  killedGrimm: pd => pd.killedGrimm,
  bronze: pd => pd.colosseumBronzeCompleted,
  silver: pd => pd.colosseumSilverCompleted,
  godtuner: pd => pd.hasGodfinder,
  collector: pd => pd.killedJarCollector || pd.collectorDefeated,
  p1: pd => pd.bossDoorStateTier1?.completed,
  p2: pd => pd.bossDoorStateTier2?.completed,
  p3: pd => pd.bossDoorStateTier3?.completed,
  p4: pd => pd.bossDoorStateTier4?.completed,
  kingsoul: pd => pd.gotQueenFragment && pd.gotKingFragment,
  voidheart: pd => pd.gotShadeCharm,
};

const SOFT = {
  geo: pd => pd.geo,
  essence: pd => pd.dreamOrbs,
  grubs: pd => pd.grubsCollected,
  ore: pd => pd.ore,
};

const NAILS = { 1: 'NAIL1', 2: 'NAIL2', 3: 'NAIL3' };

function missingNail(pd, level) {
  if ((pd.nailSmithUpgrades ?? 0) >= level) return null;
  return NAILS[level] ? msg('req.nail', { nail: term(NAILS[level]) }) : msg('req.previousUpgrade');
}

/** Sépare les prérequis non remplis d'une entrée : { hard: [message], soft: [{ kind, need, have }] }. */
export function missingRequirements(pd, tokens = []) {
  const hard = [], soft = [];
  for (const token of tokens) {
    const [name, value] = token.split(':');
    if (name === 'nail') {
      const missing = missingNail(pd, +value);
      if (missing) hard.push(missing);
    } else if (SOFT[name]) {
      const have = SOFT[name](pd) ?? 0;
      if (have < +value) soft.push({ kind: name, need: +value, have });
    } else if (HARD[name] && !HARD[name](pd)) {
      hard.push(msg(`req.${name}`));
    }
  }
  return { hard, soft };
}

export const geoCost = entry => +((entry.r ?? []).find(t => t.startsWith('geo:'))?.split(':')[1] ?? 0);
export const isKnownRequirement = name => name === 'nail' || name in SOFT || name in HARD;
export const hardRequirementNames = Object.keys(HARD);
