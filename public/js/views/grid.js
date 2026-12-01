import { $, esc, img, normalize, percent, setHtml } from '../dom.js';
import { SECTION_ICON, npcIcon } from '../icons.js';
import { store } from '../store.js';
import { mapButton } from './shared.js';

const tally = results => {
  const possible = results.filter(([status]) => status !== 'na');
  return { done: possible.filter(([status]) => status === 'done').length, total: possible.length };
};

/** Sections repliées. « nom » : repliée par l'utilisateur ; « !nom » : terminée mais rouverte par l'utilisateur. */
export class FoldState {
  #keys = new Set(store.get('closed', []));

  isClosed(section, complete) { return this.#keys.has(section) || (complete && !this.#keys.has(`!${section}`)); }

  toggle(section, complete) {
    const closing = !this.isClosed(section, complete);
    this.#keys.delete(section);
    this.#keys.delete(`!${section}`);
    if (closing && !complete) this.#keys.add(section);
    if (!closing && complete) this.#keys.add(`!${section}`);
    store.set('closed', [...this.#keys]);
    return closing;
  }
}

export function renderTabs({ i18n, catalog, state, tab }) {
  setHtml($('#tabs'), catalog.groups.map(group => {
    const { done, total } = tally(group.sections.flatMap(section => state.res[section]));
    const current = group.id === tab;
    return `<button type="button" data-tab="${esc(group.id)}" class="${current ? 'on' : ''}" ${current ? 'aria-current="true"' : ''}>${esc(i18n.t(`group.${group.id}`))}<small>${done}/${total}</small></button>`;
  }).join(''));
}

function rowHtml(ctx, section, entry, [status, detail], isNew) {
  const { i18n, catalog } = ctx;
  const hint = i18n.hint(section, entry.k), url = catalog.wikiUrl(section, entry.k), npc = npcIcon(entry);
  const links = url ? `<a class="li-w" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="${esc(i18n.t('map.wikiTitle'))}">${esc(i18n.t('map.wiki'))}</a>${mapButton(ctx, section, entry.k)}` : '';
  return `<li class="${status}${isNew ? ' flash' : ''}"><i class="st ${status}"></i><span class="li-ic">${img(catalog.icon(section, entry.k))}</span><span class="li-name">${esc(i18n.name(section, entry.k))}</span>
    <span class="li-end">${detail ? `<span class="li-det">${esc(i18n.t(detail))}</span> ` : ''}${links}</span>
    ${hint ? `<span class="li-hint">${npc ? img(npc, 'npc') : ''}${esc(hint)}</span>` : ''}</li>`;
}

function isVisible({ i18n }, filters, section, entry, [status, detail]) {
  if (status === 'done' && !filters.showDone && !filters.query) return false;
  if (status === 'na' && !filters.showNa) return false;
  if (!filters.query) return true;
  return normalize(`${i18n.name(section, entry.k)} ${i18n.hint(section, entry.k)} ${detail ? i18n.t(detail) : ''}`).includes(filters.query);
}

function sectionHtml(ctx, section, filters, previous) {
  const { i18n, catalog, state, folds } = ctx;
  const results = state.res[section];
  const rows = catalog.entries(section).flatMap((entry, i) => {
    if (!isVisible(ctx, filters, section, entry, results[i])) return [];
    const isNew = previous && results[i][0] === 'done' && previous[section]?.[i]?.[0] !== 'done';
    return [rowHtml(ctx, section, entry, results[i], isNew)];
  });
  if (filters.query && !rows.length) return '';
  const { done, total } = tally(results);
  const complete = total > 0 && done === total;
  const closed = !filters.query && folds.isClosed(section, complete);
  const pct = state.sectionPct[section];
  return `<div class="sec ${complete ? 'complete' : ''} ${closed ? 'closed' : ''}" data-section="${esc(section)}">
    <button type="button" class="sec-head" aria-expanded="${!closed}">${img(SECTION_ICON[section], 'ic sec-ic')}<h3>${esc(i18n.t(`section.${section}`))}</h3>${pct ? `<span class="pctbadge">${+pct[0].toFixed(2)} / ${+pct[1].toFixed(2)} %</span>` : ''}<span class="count"><b>${done}</b> / ${total}</span></button>
    <div class="mini"><i data-w="${percent(done, total)}"></i></div>
    <ul>${rows.join('') || `<li class="empty">${esc(i18n.t(complete ? 'grid.complete' : 'grid.empty'))}</li>`}</ul></div>`;
}

export function renderGrid(ctx, previous = null) {
  const group = ctx.catalog.groups.find(g => g.id === ctx.tab) ?? ctx.catalog.groups[0];
  const filters = { showDone: $('#showDone').checked, showNa: $('#showNa').checked, query: normalize($('#q').value.trim()) };
  const html = group.sections.map(section => sectionHtml(ctx, section, filters, previous)).join('');
  setHtml($('#grid'), html || `<p class="sub">${esc(ctx.i18n.t('grid.noResult'))}</p>`);
}
