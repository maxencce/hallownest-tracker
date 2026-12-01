// Statuts possibles d'un élément : [statut] ou [statut, message de détail].
export const DONE = 'done';       // fait
export const PARTIAL = 'partial'; // en cours
export const TODO = 'todo';       // à faire
export const NA = 'na';           // impossible sur cette partie

export const doneIf = condition => [condition ? DONE : TODO];
export const progress = (value, max) => (value >= max ? DONE : value > 0 ? PARTIAL : TODO);
