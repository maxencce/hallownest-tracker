// Choix de l'icône d'un élément. Les images sont lues dans le jeu de l'utilisateur (src/game/).
const SMALL_SECTION = 60; // au-delà, une icône de section répétée n'apporte rien

export const SECTION_ICON = {
  bosses: 'b_falseknight', charms: 'it_charm', equipment: 'ab_claw', nailUpgrades: 'nail4', nailArts: 'art_cyclone', spells: 'sp_fireball1',
  maskShards: 'it_mask', vesselFragments: 'it_vessel', dreamNail: 'dreamnail', warriorDreams: 'it_essence2', dreamers: 'pin_watcher',
  colosseum: 'pin_colosseum', grimmTroupe: 'pin_grimm', lifeblood: 'pin_lifeblood', godmaster: 'npc_godseeker', charmNotches: 'it_notch',
  essentialsCollectibles: 'it_slykey', grubs: 'pin_grub', whisperingRoots: 'pin_root', relicsWanderersJournal: 'it_journal',
  relicsHallownestSeal: 'it_seal', relicsKingsIdol: 'it_idol', relicsArcaneEgg: 'it_egg', rancidEggs: 'it_rancid', items: 'it_quill',
  geoChests: 'it_geo', geoRocks: 'it_geo', essentialsStagStations: 'pin_stag', achievementsMaps: 'it_maps', corniferNotes: 'npc_iselda',
  secretRooms: 'it_secret', worldInteractions: 'pin_bench', essentialsWorldInteractions: 'pin_spa', essentialsBosses: 'b_mawlek',
  achievementsBosses: 'end_a', achievementsCollectibles: 'it_journalhunter', achievementsWorldInteractions: 'it_mushroom',
  huntersJournal: 'it_journalhunter', huntersJournalOptional: 'journal/HunterMark', pantheonOfTheMaster: 'gg_nailmasters',
  pantheonOfTheArtist: 'gg_paint', pantheonOfTheSage: 'gg_sly', pantheonOfTheKnight: 'gg_pure', pantheonOfHallownest: 'end_d',
  hallOfGods: 'gg_voididol', godhomeStatistics: 'gg_mask', steamCollection: 'it_charm', steamBosses: 'b_falseknight', steamStory: 'end_a',
  steamChoices: 'npc_nailsmith', steamGodhome: 'gg_mask', steamChallenges: 'pct100',
};

const KEY_ICON = {
  bossGruzMother: 'journal/BigFly', falseKnightDefeated: 'journal/FalseKnight', hornet1Defeated: 'journal/Hornet', defeatedDungDefender: 'journal/DungDefender',
  bossBroodingMawlek: 'journal/Mawlek', mageLordDefeated: 'journal/MageLord', defeatedMantisLords: 'journal/MantisLord', killedMimicSpider: 'journal/MimicSpider',
  killedInfectedKnight: 'journal/InfectedKnight', collectorDefeated: 'journal/JarCollector', defeatedMegaJelly: 'journal/MegaJellyfish',
  hornetOutskirtsDefeated: 'b_hornet2', killedTraitorLord: 'journal/TraitorLord', killedBlackKnight: 'journal/BlackKnight',
  hasDash: 'ab_dash', hasWalljump: 'ab_claw', hasSuperDash: 'ab_cdash', hasDoubleJump: 'ab_wings', hasAcidArmour: 'ab_tear', hasKingsBrand: 'ab_kingsbrand', hasShadowDash: 'ab_shade',
  sharpenedNail: 'nail1', channeledNail: 'nail2', coiledNail: 'nail3', pureNail: 'nail4',
  hasDashSlash: 'art_dash', hasUpwardSlash: 'art_upper', hasCyclone: 'art_cyclone',
  vengefulSpirit: 'sp_fireball1', shadeSoul: 'sp_fireball2', desolateDive: 'sp_quake1', descendingDark: 'sp_quake2', howlingWraiths: 'sp_scream1', abyssShriek: 'sp_scream2',
  hasDreamNail: 'dreamnail', dreamNailUpgraded: 'dreamnail2', mothDeparted: 'npc_seer',
  aladarSlugDefeated: 'journal/GhostAladar', xeroDefeated: 'journal/GhostXero', mumCaterpillarDefeated: 'journal/GhostMarmu', elderHuDefeated: 'journal/GhostHu',
  galienDefeated: 'journal/GhostGalien', noEyesDefeated: 'journal/GhostNoEyes', markothDefeated: 'journal/GhostMarkoth',
  lurienDefeated: 'pin_watcher', monomonDefeated: 'pin_teacher', hegemolDefeated: 'pin_beast',
  colosseumBronzeCompleted: 'col_bronze', colosseumSilverCompleted: 'col_silver', colosseumGoldCompleted: 'col_gold',
  killedGrimm: 'journal/Grimm', grimmChildLevel: 'journal/NightmareGrimm', killedHiveKnight: 'journal/HiveKnight',
  hasGodfinder: 'npc_godseeker', pantheonMaster: 'gg_nailmasters', pantheonArtist: 'gg_paint', pantheonSage: 'gg_sly', pantheonKnight: 'gg_pure', pantheonHallownest: 'end_d',
  killedMegaMossCharger: 'journal/MegaMossCharger', pantheonSoulWarrior: 'journal/MageKnight', shadeSoulWarrior: 'journal/MageKnight',
  pantheonCrystalGuardian: 'journal/MegaBeamMiner', pantheonEnragedGuardian: 'journal/MegaBeamMiner', killedBigBuzzer: 'journal/BigBuzzer',
  killedOblobble: 'journal/Oblobble', killedLobsterLancer: 'journal/LobsterLancer', killedFlukeMother: 'journal/FlukeMother', killedNailBros: 'journal/NailBros',
  killedPaintmaster: 'journal/Paintmaster', killedNailsage: 'journal/Nailsage', killedHollowKnightPrime: 'journal/HollowKnightPrime',
  falseKnightDreamDefeated: 'journal/FalseKnight', mageLordDreamDefeated: 'journal/MageLord', infectedKnightDreamDefeated: 'journal/InfectedKnight',
  whiteDefenderDefeated: 'journal/WhiteDefender', greyPrinceDefeated: 'journal/GreyPrince', killedHollowKnight: 'journal/HollowKnight', killedFinalBoss: 'journal/FinalBoss',
  hasLantern: 'ab_lantern', shopkeeperKey: 'it_slykey', elegantKey: 'it_elegantkey', loveKey: 'it_lovekey', slySimpleKey: 'it_simplekey',
  simpleKeyCityOfTears: 'it_simplekey', simpleKeyAncientBasin: 'it_simplekey', gotLurkerKey: 'it_simplekey', hasTramPass: 'it_tram',
  gotQueenFragment: 'kingsoul', gotKingFragment: 'kingsoul', grubsCollected: 'pin_grub', grubRewards: 'npc_grubfather', charmsOwned: 'it_charm', dreamOrbs: 'it_essence',
  hasQuill: 'it_quill', cityCrest: 'it_citykey', hasDreamGate: 'npc_seer', fragileHealth_unbreakable: 'charms/23', fragileGreed_unbreakable: 'charms/24',
  fragileStrength_unbreakable: 'charms/25', hasMap: 'it_map', hasJournal: 'it_journalhunter', hasHuntersMark: 'journal/HunterMark', killsBigBuzzer: 'journal/BigBuzzer',
  salubraBlessing: 'npc_salubra', gotShadeCharm: 'voidheart', zoteStatus: 'journal/Zote', nailsmithStatus: 'npc_nailsmith', xunRewardGiven: 'it_flower',
  gotCharm_36: 'kingsoul', maskShardDelicateFlower: 'it_flower', vesselFragmentFountain: 'it_geo', unlockedCompletionRate: 'pin_blackegg',
  bankerAccountPurchased: 'npc_banker', millibelleLeft: 'npc_banker', millibelleCheckedStand: 'npc_banker', bankerSpaMet: 'npc_banker', millibelleReclaimedAllGeo: 'npc_banker',
  jijiDoorUnlocked: 'npc_jiji', nightmareLanternLit: 'pin_grimm', godseekerUnlocked: 'npc_godseeker', blueVineDoor: 'pin_lifeblood',
};

// Succès Steam : l'image de ce qu'ils récompensent. Ceux qui suivent un autre élément (c.p.ref) prennent son icône.
const STEAM_ICON = {
  CHARMED: 'it_charm', ENCHANTED: 'it_charm', PROTECTED: 'it_mask', MASKED: 'it_mask', SOULFUL: 'it_vessel', WORLDSOUL: 'it_vessel',
  ATTUNEMENT: 'it_essence', GRUBFRIEND: 'pin_grub', METAMORPHOSIS: 'pin_grub', STAG_STATION_HALF: 'pin_stag', HUNTER_1: 'it_journalhunter',
  HUNTER_2: 'journal/HunterMark', FK_DEFEAT: 'b_falseknight', HORNET_1: 'b_hornet', HORNET_2: 'b_hornet2', SOUL_MASTER_DEFEAT: 'b_magelord',
  BROKEN_VESSEL: 'b_brokenvessel', DUNG_DEFENDER: 'b_dung', WHITE_DEFENDER: 'b_whitedef', MANTIS_LORDS: 'b_mantis', COLLECTOR: 'b_collector',
  TRAITOR_LORD: 'b_traitor', NIGHTMARE_GRIMM: 'journal/NightmareGrimm', ZOTE: 'b_zote', GREY_PRINCE: 'b_greyprince', ENDING_A: 'end_a',
  ENDING_B: 'end_b', ENDING_C: 'end_c', VOID: 'voidheart', ENDINGD: 'end_d', NEGLECT: 'journal/Zote', NAILSMITH_KILL: 'nail4',
  NAILSMITH_SPARE: 'npc_nailsmith', MR_MUSHROOM: 'it_mushroom', BANISHMENT: 'pin_grimm', COMPLETION: 'pct100', COMPLETIONGG: 'pct_pure',
  SPEEDRUN_1: 'ab_dash', SPEEDRUN_2: 'ab_shade', SPEED_COMPLETION: 'pct100', STEELSOUL: 'pin_shade', STEELSOUL_COMPLETION: 'pin_shade',
};

export const npcIcon = entry => (entry.npc ? `npc_${entry.npc}` : null);

export function entryIcon(section, entry, sectionSize) {
  if (entry.c?.t === 'steam') return STEAM_ICON[entry.k] ?? KEY_ICON[entry.c.p?.ref] ?? SECTION_ICON[section];
  if (KEY_ICON[entry.k]) return KEY_ICON[entry.k];
  const charm = /^gotCharm_(\d+)$/.exec(entry.k);
  if (charm) return `charms/${charm[1]}`;
  if (entry.c?.t === 'journal') return `journal/${entry.c.n}`;
  if (entry.k.startsWith('mrMushroomState')) return 'it_mushroom';
  if (entry.k.startsWith('paleOre')) return 'it_ore';
  if (section === 'hallOfGods') return null;
  return sectionSize <= SMALL_SECTION ? SECTION_ICON[section] : null;
}
