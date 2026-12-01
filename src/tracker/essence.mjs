// Plan Essence : paliers de la Voyante et sources uniques restantes.
// Valeurs : hollowknight.wiki/w/Dream_Nail#Essence
import { msg } from './message.mjs';
import { missingRequirements } from './requirements.mjs';
import { DONE } from './status.mjs';
import { isZoteLost } from './world-rules.mjs';

const SEER_REWARDS = [
  { need: 100, id: 'HALLOWNEST_SEAL', got: pd => pd.dreamReward1 },
  { need: 200, id: 'GLADE', got: pd => pd.gladeDoorOpened },
  { need: 300, id: 'PALE_ORE', got: pd => pd.dreamReward3 },
  { need: 500, id: 'CHARM_30', got: pd => pd.gotCharm_30, p112: true },
  { need: 700, id: 'VESSEL_FRAGMENT', got: pd => pd.dreamReward5, p112: true },
  { need: 900, id: 'DREAMGATE', got: pd => pd.hasDreamGate },
  { need: 1200, id: 'ARCANE_EGG', got: pd => pd.dreamReward6 },
  { need: 1500, id: 'MASK_SHARD', got: pd => pd.dreamReward7, p112: true },
  { need: 1800, id: 'AWOKEN_NAIL', got: pd => pd.dreamNailUpgraded, p112: true },
  { need: 2400, entry: ['dreamNail', 'mothDeparted'], got: pd => pd.mothDeparted, p112: true },
];

const WARRIORS = { aladarSlugDefeated: 100, xeroDefeated: 100, mumCaterpillarDefeated: 150, elderHuDefeated: 100, galienDefeated: 200, noEyesDefeated: 200, markothDefeated: 250 };
const DREAM_BOSSES = { falseKnightDreamDefeated: 300, mageLordDreamDefeated: 300, infectedKnightDreamDefeated: 400, whiteDefenderDefeated: 300, greyPrinceDefeated: 300 };
const DEFAULT_TIER = 3;

function warriorSources(pd, catalog, res) {
  return catalog.sections.warriorDreams.entries
    .filter((_e, i) => res.warriorDreams[i][0] !== DONE)
    .map(e => ({ kind: 'warrior', entry: ['warriorDreams', e.k], v: WARRIORS[e.k] ?? 0, blocked: missingRequirements(pd, e.r).hard, prio: 0, t: e.t ?? DEFAULT_TIER }));
}

function bossSources(pd) {
  return Object.entries(DREAM_BOSSES)
    .filter(([key]) => pd[key] !== true && pd[key] !== undefined && !(key === 'greyPrinceDefeated' && isZoteLost(pd)))
    .map(([key, v]) => ({ kind: 'boss', entry: ['achievementsBosses', key], v, blocked: pd.hasDreamNail ? [] : [msg('req.dreamnail')], prio: 1, t: 0 }));
}

function rootSources(catalog, res) {
  return catalog.sections.whisperingRoots.entries
    .filter((_e, i) => res.whisperingRoots[i][0] !== DONE)
    .map(e => ({ kind: 'root', entry: ['whisperingRoots', e.k], v: e.essence, icon: 'pin_root', blocked: [], prio: 2, t: 0 }));
}

export function essencePlan(pd, catalog, res) {
  const essence = pd.dreamOrbs ?? 0;
  const rewards = SEER_REWARDS.map(({ got, p112, ...reward }) => {
    const claimed = !!got(pd);
    return { ...reward, p112: !!p112, claimed, ready: !claimed && essence >= reward.need };
  });
  const sources = [...warriorSources(pd, catalog, res), ...rootSources(catalog, res), ...bossSources(pd)]
    .sort((a, b) => (a.blocked.length - b.blocked.length) || (a.prio - b.prio) || (a.t - b.t) || (b.v - a.v));
  const available = sources.filter(s => !s.blocked.length).reduce((sum, s) => sum + s.v, 0);
  return { essence, rewards, sources, available, projected: essence + available, next: rewards.find(r => !r.claimed && r.need > essence) ?? null };
}
