// Dans quelle zone se trouve un élément ? Son indice cite toujours le lieu : on lit le premier lieu nommé.
const INSIDE = { // zone → lieux qui en font partie (identifiants du glossaire)
  DIRTMOUTH: [], KINGS_PASS: [],
  CROSSROADS: ['CROSSROADS_INF', 'ANCESTRAL_MOUND', 'EGG_TEMPLE'],
  GREENPATH: ['LAKE_UNN', 'STONE_SANCTUARY'],
  CLIFFS: ['JONIS_REPOSE', 'STAG_NEST'],
  FUNGAL: ['FUNGAL_CORE', 'MANTIS_VILLAGE', 'QUEENS_STATION'],
  FOG: ['ARCHIVES', 'OVERGROWN_MOUND'],
  CITY: ['SANCTUM', 'SPIRE', 'LOVE_TOWER', 'KINGS_STATION', 'STOREROOMS', 'PLEASURE_HOUSE'],
  PEAK: ['CRYSTAL_MOUND', 'CROWN'],
  RESTING: ['GLADE', 'BLUE_LAKE'],
  WATERWAYS: ['ISMAS_GROVE', 'JUNK_PIT'],
  GARDENS: [],
  DEEPNEST: ['FAILED_TRAM', 'DISTANT_VILLAGE', 'BEASTS_DEN', 'WEAVERS_DEN'],
  BASIN: ['PALACE_GROUNDS', 'HIDDEN_STATION'],
  ABYSS: ['BIRTHPLACE'],
  EDGE: ['CAST_OFF'], COLOSSEUM: ['TRIAL_WARRIOR', 'TRIAL_CONQUEROR', 'TRIAL_FOOL'],
  HIVE: [], WHITE_PALACE: ['PATH_OF_PAIN'],
  GODHOME: ['HALL_OF_GODS', 'LAND_OF_STORMS'],
};

const NPC_ZONE = { sly: 'DIRTMOUTH', iselda: 'DIRTMOUTH', salubra: 'CROSSROADS', grubfather: 'CROSSROADS', legeater: 'FUNGAL', seer: 'RESTING', nailsmith: 'CITY', lemm: 'CITY', hunter: 'GREENPATH', banker: 'FOG' };

// Nom interne de la zone dans la sauvegarde → zone du tracker.
const GAME_ZONE = {
  TOWN: 'DIRTMOUTH', KINGS_PASS: 'KINGS_PASS', CLIFFS: 'CLIFFS', JONI_GRAVE: 'CLIFFS', CROSSROADS: 'CROSSROADS', SHAMAN_TEMPLE: 'CROSSROADS', FINAL_BOSS: 'CROSSROADS',
  GREEN_PATH: 'GREENPATH', ACID_LAKE: 'GREENPATH', NOEYES_TEMPLE: 'GREENPATH', ROYAL_GARDENS: 'GARDENS', FOG_CANYON: 'FOG', MONOMON_ARCHIVE: 'FOG', OVERGROWN_MOUND: 'FOG',
  WASTES: 'FUNGAL', MANTIS_VILLAGE: 'FUNGAL', QUEENS_STATION: 'FUNGAL', DEEPNEST: 'DEEPNEST', RUINED_TRAMWAY: 'DEEPNEST', DISTANT_VILLAGE: 'DEEPNEST', BEASTS_DEN: 'DEEPNEST',
  HIVE: 'HIVE', MINES: 'PEAK', PEAK: 'PEAK', CRYSTAL_MOUND: 'PEAK', RESTING_GROUNDS: 'RESTING', BLUE_LAKE: 'RESTING', GLADE: 'RESTING',
  CITY: 'CITY', ROYAL_QUARTER: 'CITY', KINGS_STATION: 'CITY', MAGE_TOWER: 'CITY', SOUL_SOCIETY: 'CITY', LURIENS_TOWER: 'CITY', LOVE_TOWER: 'CITY',
  COLOSSEUM: 'COLOSSEUM', ABYSS: 'BASIN', PALACE_GROUNDS: 'BASIN', ABYSS_DEEP: 'ABYSS', WHITE_PALACE: 'WHITE_PALACE', WATERWAYS: 'WATERWAYS', ISMAS_GROVE: 'WATERWAYS', GODSEEKER_WASTE: 'WATERWAYS',
  OUTSKIRTS: 'EDGE', WYRMSKIN: 'EDGE', GODS_GLORY: 'GODHOME',
};

const MULTI = new Set(['huntersJournal', 'huntersJournalOptional']); // une créature peut vivre dans plusieurs zones

export const ZONES = Object.keys(INSIDE);
export const zoneOfGame = id => GAME_ZONE[id] ?? null;

export class ZoneIndex {
  #zones = new Map(); // « section.clé » → zones

  constructor(i18n, catalog) {
    const places = ZONES.flatMap(zone => [zone, ...INSIDE[zone]].map(id => [i18n.term(id), zone]));
    for (const group of catalog.groups) for (const section of group.sections) for (const entry of catalog.entries(section)) {
      if (entry.c?.t === 'steam') continue; // un succès Steam décrit un exploit, pas un lieu
      this.#zones.set(`${section}.${entry.k}`, this.#find(places, i18n.hint(section, entry.k), entry.npc, MULTI.has(section)));
    }
  }

  of(section, key) { return this.#zones.get(`${section}.${key}`) ?? []; }

  #find(places, hint, npc, all) {
    const found = places.map(([name, zone]) => ({ zone, at: hint.indexOf(name), length: name.length })).filter(p => p.at >= 0)
      .sort((a, b) => a.at - b.at || b.length - a.length);
    if (!found.length) return NPC_ZONE[npc] ? [NPC_ZONE[npc]] : [];
    return all ? [...new Set(found.map(p => p.zone))] : [found[0].zone];
  }
}
