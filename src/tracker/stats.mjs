// Chiffres clés de la partie.
const MAP_ZONES = ['NONE', 'TEST_AREA', 'KINGS_PASS', 'CLIFFS', 'TOWN', 'CROSSROADS', 'GREEN_PATH', 'ROYAL_GARDENS', 'FOG_CANYON', 'WASTES',
  'DEEPNEST', 'HIVE', 'BONE_FOREST', 'PALACE_GROUNDS', 'MINES', 'RESTING_GROUNDS', 'CITY', 'DREAM_WORLD', 'COLOSSEUM', 'ABYSS', 'ROYAL_QUARTER',
  'WHITE_PALACE', 'SHAMAN_TEMPLE', 'WATERWAYS', 'QUEENS_STATION', 'OUTSKIRTS', 'KINGS_STATION', 'MAGE_TOWER', 'TRAM_UPPER', 'TRAM_LOWER',
  'FINAL_BOSS', 'SOUL_SOCIETY', 'ACID_LAKE', 'NOEYES_TEMPLE', 'MONOMON_ARCHIVE', 'MANTIS_VILLAGE', 'RUINED_TRAMWAY', 'DISTANT_VILLAGE',
  'ABYSS_DEEP', 'ISMAS_GROVE', 'WYRMSKIN', 'LURIENS_TOWER', 'LOVE_TOWER', 'GLADE', 'BLUE_LAKE', 'PEAK', 'JONI_GRAVE', 'OVERGROWN_MOUND',
  'CRYSTAL_MOUND', 'BEASTS_DEN', 'GODS_GLORY', 'GODSEEKER_WASTE'];

const RELIC_VALUE = { trinket1: 200, trinket2: 450, trinket3: 800, trinket4: 1200 };
const SOUL_PER_VESSEL = 33;

const zoneOf = pd => (typeof pd.mapZone === 'number' ? MAP_ZONES[pd.mapZone] : pd.mapZone) || null;

export function computeStats(pd, pct) {
  return {
    gamePct: pd.completionPercentage ?? 0,
    pct,
    playTime: pd.playTime ?? 0,
    geo: pd.geo ?? 0,
    bank: Math.max(0, pd.bankerBalance ?? 0),
    shadeGeo: Math.abs(pd.geoPool ?? 0),
    essence: pd.dreamOrbs ?? 0,
    masks: pd.maxHealthBase ?? 5,
    soulVessels: Math.floor((pd.MPReserveMax ?? 0) / SOUL_PER_VESSEL),
    notches: pd.charmSlots ?? 3,
    charmsOwned: pd.charmsOwned ?? 0,
    nail: pd.nailSmithUpgrades ?? 0,
    nailDamage: pd.nailDamage ?? 5,
    ore: pd.ore ?? 0,
    simpleKeys: pd.simpleKeys ?? 0,
    rancidEggs: pd.rancidEggs ?? 0,
    relics: {
      journal: pd.trinket1 ?? 0, seal: pd.trinket2 ?? 0, idol: pd.trinket3 ?? 0, egg: pd.trinket4 ?? 0,
      geo: Object.entries(RELIC_VALUE).reduce((sum, [key, value]) => sum + (pd[key] || 0) * value, 0),
    },
    grubs: pd.grubsCollected ?? 0,
    journal: [pd.journalEntriesCompleted ?? 0, pd.journalNotesCompleted ?? 0, pd.journalEntriesTotal ?? 0],
    steelSoul: pd.permadeathMode > 0,
    zone: zoneOf(pd),
    bench: pd.respawnScene || '',
    version: pd.version || '',
    endings: { hollowKnight: !!pd.killedHollowKnight, radiance: !!pd.killedFinalBoss, voidHeart: !!pd.gotShadeCharm },
  };
}
