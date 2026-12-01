// Détails chiffrés ajoutés aux éléments à étapes encore inachevés.
import { msg } from './message.mjs';
import { DONE } from './status.mjs';

const flames = pd => ({ flames: pd.flamesCollected ?? 0, level: pd.grimmChildLevel ?? 0 });
const essence = max => pd => msg('detail.essence', { n: pd.dreamOrbs ?? 0, max });
const pantheon = tier => pd => {
  const door = pd[`bossDoorStateTier${tier}`];
  return door && !door.completed ? msg(door.unlocked ? 'detail.doorUnlocked' : 'detail.doorLocked') : null;
};

const DETAILS = [
  ['grimmTroupe', 'killedGrimm', pd => msg('detail.flames', flames(pd))],
  ['grimmTroupe', 'grimmChildLevel', pd => msg('detail.ritual', flames(pd))],
  ['dreamNail', 'dreamNailUpgraded', essence(1800)],
  ['dreamNail', 'mothDeparted', essence(2400)],
  ['charms', 'gotCharm_35', pd => msg('detail.grubs', { n: pd.grubsCollected ?? 0 })],
  ['vesselFragments', 'vesselFragmentFountain', pd => msg('detail.fountain', { n: pd.fountainGeo ?? 0 })],
  ['godmaster', 'pantheonMaster', pantheon(1)],
  ['godmaster', 'pantheonArtist', pantheon(2)],
  ['godmaster', 'pantheonSage', pantheon(3)],
  ['godmaster', 'pantheonKnight', pantheon(4)],
];

export function applyDetails(pd, catalog, res) {
  for (const [section, key, build] of DETAILS) {
    const i = catalog.sections[section].entries.findIndex(e => e.k === key);
    if (i < 0 || res[section][i][0] === DONE) continue;
    const detail = build(pd);
    if (detail) res[section][i] = [res[section][i][0], detail];
  }
}
