// L'évaluation ne produit aucun texte : elle renvoie des clés de message que la page traduit.
// Un paramètre peut être une valeur, un terme du glossaire, une entrée du catalogue ou un autre message.
export const msg = (key, params) => (params ? { m: key, p: params } : { m: key });
export const term = id => ({ term: id });
export const entryRef = (section, key) => ({ entry: [section, key] });
