import { esc } from '../dom.js';

/** Bouton « carte », commun aux listes et aux objectifs. */
export function mapButton({ i18n, catalog }, section, key) {
  if (!catalog.entry(section, key)?.w) return '';
  return `<button type="button" class="li-map" data-section="${esc(section)}" data-key="${esc(key)}" title="${esc(i18n.t('map.buttonTitle'))}">${esc(i18n.t('map.button'))}</button>`;
}

export const needLabel = (i18n, need) => i18n.t(`need.${need.kind}`, { n: need.need - need.have });
