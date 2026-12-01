import { esc } from '../dom.js';

/** Bouton « carte », commun aux objectifs et à la fiche : ouvre la grande fenêtre. */
export function mapButton({ i18n, catalog }, section, key, { cls = 'link', label = 'map.button' } = {}) {
  if (!catalog.entry(section, key)?.w) return '';
  return `<button type="button" class="li-map ${cls}" data-section="${esc(section)}" data-key="${esc(key)}" aria-label="${esc(i18n.t('map.buttonTitle', { name: i18n.name(section, key) }))}">${esc(i18n.t(label))}</button>`;
}

export const needLabel = (i18n, need) => i18n.t(`need.${need.kind}`, { n: need.need - need.have });
export const requirements = (i18n, messages) => messages.map(m => i18n.t(m)).join(', ');

/** Ce qui bloque un élément du 112 %, ou null. */
export const blockedReason = (state, section, key) => state.advice.blocked.find(b => b.sk === section && b.k === key)?.why ?? null;
