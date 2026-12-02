// Recalcul du 112 %.
import { DONE } from './status.mjs';

const COMPLETION_GROUP = 'p112';
const PIECES = { maskShards: 4, vesselFragments: 3 }; // seuls les masques et réceptacles complets comptent

const STORY_GROUP = 'story';

export const completionSections = catalog => catalog.groups.find(g => g.id === COMPLETION_GROUP).sections;
/** Ce que le conseil propose : le 112 %, puis les fins du jeu. */
export const adviceSections = catalog => [...completionSections(catalog), ...(catalog.groups.find(g => g.id === STORY_GROUP)?.sections ?? [])];

export function computeCompletion(catalog, res) {
  const sectionPct = {};
  let pct = 0;
  for (const name of completionSections(catalog)) {
    const section = catalog.sections[name];
    const done = res[name].filter(([status]) => status === DONE).length;
    const pieces = PIECES[name];
    const worth = pieces ? Math.floor(done / pieces) : done * section.pct;
    const max = pieces ? Math.floor(section.entries.length / pieces) : section.entries.length * section.pct;
    sectionPct[name] = [worth, max];
    pct += worth;
  }
  return { pct: Math.round(pct * 100) / 100, sectionPct };
}
