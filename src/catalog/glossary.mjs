// Les textes citent les noms du jeu par jeton ({GREENPATH}) : le glossaire donne le nom officiel dans chaque langue.
// Les paramètres de message sont en minuscules ({count}) et restent intacts ici.
const TOKEN = /\{([A-Z][A-Z0-9_]*)\}/g;

export function resolveText(text, glossary, lang) {
  return text.replace(TOKEN, (_match, id) => {
    const term = glossary[id]?.[lang];
    if (term === undefined) throw new Error(`terme inconnu : ${id} (${lang})`);
    return term;
  });
}

export function resolveTerms(node, glossary, lang) {
  if (typeof node === 'string') return resolveText(node, glossary, lang);
  if (Array.isArray(node)) return node.map(child => resolveTerms(child, glossary, lang));
  if (node && typeof node === 'object') return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, resolveTerms(v, glossary, lang)]));
  return node;
}

export const termsFor = (glossary, lang) => Object.fromEntries(Object.entries(glossary).map(([id, term]) => [id, term[lang]]));
