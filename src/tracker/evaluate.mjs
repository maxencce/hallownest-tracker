// Évalue une sauvegarde déchiffrée contre le catalogue. Fonction pure : ni accès disque, ni texte.
import { listAbilities } from './abilities.mjs';
import { advise } from './advice.mjs';
import { runCheck } from './checks.mjs';
import { computeCompletion } from './completion.mjs';
import { applyDetails } from './details.mjs';
import { essencePlan } from './essence.mjs';
import { computeStats } from './stats.mjs';

function createContext(save, steam) {
  const pd = save.playerData, scene = save.sceneData ?? {};
  return {
    pd,
    items: new Set((scene.persistentBoolItems ?? []).filter(i => i.activated).map(i => `${i.sceneName}|${i.id}`)),
    rocks: new Map((scene.geoRocks ?? []).map(r => [`${r.sceneName}|${r.id}`, r.hitsLeft])),
    statusOf: {}, // statut par clé, pour les éléments qui renvoient à un autre
    res: {}, // sections déjà évaluées
    steam, // succès Steam obtenus (Set), ou null si Steam est introuvable
  };
}

function evaluateSections(ctx, catalog) {
  const { res } = ctx;
  for (const [name, section] of Object.entries(catalog.sections)) {
    res[name] = section.entries.map(entry => (ctx.statusOf[entry.k] = runCheck(ctx, entry)));
  }
  return res;
}

/** steam : noms des succès Steam obtenus, ou null si on ne les connaît pas. */
export function evaluate(save, catalog, steam = null) {
  if (!save?.playerData) throw new Error('sauvegarde non reconnue');
  const ctx = createContext(save, steam);
  const res = evaluateSections(ctx, catalog);
  applyDetails(ctx.pd, catalog, res);
  const { pct, sectionPct } = computeCompletion(catalog, res);
  const stats = computeStats(ctx.pd, pct);
  return {
    res, stats, sectionPct,
    advice: advise(ctx.pd, catalog, res, stats),
    abilities: listAbilities(ctx.pd, catalog, res),
    essence: essencePlan(ctx.pd, catalog, res),
  };
}
