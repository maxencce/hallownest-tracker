// Capacités et objets clés. req = prérequis du catalogue débloqué ; pct = valeur dans le 112 %.
import { completionSections } from './completion.mjs';
import { msg } from './message.mjs';
import { DONE } from './status.mjs';

const essenceNeed = max => pd => msg('detail.essence', { n: pd.dreamOrbs ?? 0, max });

const ABILITIES = [
  { id: 'MOTHWING_CLOAK', kind: 'movement', has: pd => pd.hasDash, req: 'dash', pct: 2, img: 'ab_dash' },
  { id: 'MANTIS_CLAW', kind: 'movement', has: pd => pd.hasWalljump, req: 'claw', pct: 2, img: 'ab_claw' },
  { id: 'CRYSTAL_HEART', kind: 'movement', has: pd => pd.hasSuperDash, req: 'cdash', pct: 2, img: 'ab_cdash' },
  { id: 'MONARCH_WINGS', kind: 'movement', has: pd => pd.hasDoubleJump, req: 'wings', pct: 2, img: 'ab_wings' },
  { id: 'ISMAS_TEAR', kind: 'movement', has: pd => pd.hasAcidArmour, req: 'tear', pct: 2, img: 'ab_tear' },
  { id: 'SHADE_CLOAK', kind: 'movement', has: pd => pd.hasShadowDash, req: 'shade', pct: 2, img: 'ab_shade' },
  { id: 'KINGS_BRAND', kind: 'movement', has: pd => pd.hasKingsBrand, req: 'kingsbrand', pct: 2, img: 'ab_kingsbrand' },
  { id: 'VENGEFUL_SPIRIT', kind: 'spell', has: pd => pd.fireballLevel >= 1, req: 'fireball', pct: 1, img: 'sp_fireball1' },
  { id: 'SHADE_SOUL', kind: 'spell', has: pd => pd.fireballLevel >= 2, pct: 1, img: 'sp_fireball2' },
  { id: 'DESOLATE_DIVE', kind: 'spell', has: pd => pd.quakeLevel >= 1, req: 'dive', pct: 1, img: 'sp_quake1' },
  { id: 'DESCENDING_DARK', kind: 'spell', has: pd => pd.quakeLevel >= 2, pct: 1, img: 'sp_quake2' },
  { id: 'HOWLING_WRAITHS', kind: 'spell', has: pd => pd.screamLevel >= 1, req: 'wraiths', pct: 1, img: 'sp_scream1' },
  { id: 'ABYSS_SHRIEK', kind: 'spell', has: pd => pd.screamLevel >= 2, pct: 1, img: 'sp_scream2' },
  { id: 'DREAM_NAIL', kind: 'dream', has: pd => pd.hasDreamNail, req: 'dreamnail', pct: 1, img: 'dreamnail' },
  { id: 'AWOKEN_NAIL', kind: 'dream', has: pd => pd.dreamNailUpgraded, req: 'awoken', pct: 1, img: 'dreamnail2', need: essenceNeed(1800) },
  { id: 'DREAMGATE', kind: 'dream', has: pd => pd.hasDreamGate, pct: 0, img: 'npc_seer', need: essenceNeed(900) },
  { id: 'LANTERN', kind: 'key', has: pd => pd.hasLantern, req: 'lantern', pct: 0, img: 'ab_lantern' },
  { id: 'SHOPKEEPER_KEY', kind: 'key', has: pd => pd.hasSlykey || pd.gaveSlykey, req: 'slykey', pct: 0, img: 'it_slykey' },
  { id: 'ELEGANT_KEY', kind: 'key', has: pd => pd.hasWhiteKey || pd.usedWhiteKey, req: 'elegantkey', pct: 0, img: 'it_elegantkey',
    hint: pd => (pd.hasWhiteKey && !pd.usedWhiteKey ? msg('ability.elegantKeyUnused') : null) },
  { id: 'LOVE_KEY', kind: 'key', has: pd => pd.hasLoveKey || pd.openedLoveDoor, req: 'lovekey', pct: 0, img: 'it_lovekey' },
  { id: 'CITY_CREST', kind: 'key', has: pd => pd.hasCityKey || pd.openedCityGate, pct: 0, img: 'it_citykey' },
  { id: 'TRAM_PASS', kind: 'key', has: pd => pd.hasTramPass, pct: 0, img: 'it_tram' },
  { id: 'GODTUNER', kind: 'key', has: pd => pd.hasGodfinder, req: 'godtuner', pct: 1, img: 'npc_godseeker',
    need: pd => msg('ability.simpleKeys', { n: pd.simpleKeys ?? 0 }) },
];

function unlockedBy(req, catalog, res) {
  if (!req) return [];
  return completionSections(catalog).flatMap(section => catalog.sections[section].entries
    .filter((e, i) => res[section][i][0] !== DONE && (e.r ?? []).includes(req))
    .map(e => [section, e.k]));
}

export function listAbilities(pd, catalog, res) {
  return ABILITIES.map(a => {
    const has = !!a.has(pd);
    return {
      id: a.id, kind: a.kind, img: a.img, pct: a.pct, has,
      unlocks: has ? [] : unlockedBy(a.req, catalog, res),
      need: !has && a.need ? a.need(pd) : null,
      hint: a.hint?.(pd) ?? null,
    };
  });
}

export const abilityIds = ABILITIES.map(a => a.id);
