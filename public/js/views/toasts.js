import { $, esc, soul } from '../dom.js';

const VISIBLE_MS = 6000, STAGGER_MS = 350, MAX_SHOWN = 6;

function toast(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `${soul('done')}<span>${esc(text)}</span>`;
  $('#toasts').append(el);
  setTimeout(() => el.remove(), VISIBLE_MS);
}

/** Annonce les éléments validés depuis la sauvegarde précédente. */
export function announceGains({ i18n, catalog }, before, after) {
  // Un boss et sa note de journal portent le même nom : une seule annonce.
  const gained = [...new Set(Object.entries(after).flatMap(([section, results]) => catalog.entries(section)
    .filter((_entry, i) => results[i][0] === 'done' && before[section]?.[i]?.[0] !== 'done')
    .map(entry => i18n.name(section, entry.k))))];
  gained.slice(0, MAX_SHOWN).forEach((name, i) => setTimeout(() => toast(i18n.t('toast.got', { name })), i * STAGGER_MS));
  if (gained.length > MAX_SHOWN) toast(i18n.t('toast.more', { n: gained.length - MAX_SHOWN }));
}
