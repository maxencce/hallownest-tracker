// Choix irréversibles de la partie qui rendent certains éléments impossibles.
export const isZoteLost = pd => pd.zoteDead === true || (pd.zoteRescuedBuzzer === false && pd.hasWalljump === true);
export const isTroupeBanished = pd => pd.destroyedNightmareLantern === true;
