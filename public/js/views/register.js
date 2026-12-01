// Registre : onglets, index des sections et éléments. Ce qui manque est en lignes, ce qui est acquis en grille d'icônes.
import { $, esc, img, normalize, setHtml, soul } from '../dom.js';
import { SECTION_ICON, npcIcon } from '../icons.js';
import { store } from '../store.js';
import { ZONES } from '../zones.js';
import { blockedReason, requirements } from './shared.js';

export const PANELS = ['character', 'essence']; // onglets qui ne sont pas des listes
const PANEL_TITLE = { character: 'stats.tab', essence: 'essence.title' };

const tally = results => {
  const possible = results.filter(([status]) => status !== 'na');
  return { done: possible.filter(([status]) => status === 'done').length, total: possible.length };
};
const isComplete = ({ done, total }) => total > 0 && done === total;
const currentGroup = ctx => ctx.catalog.groups.find(g => g.id === ctx.tab) ?? ctx.catalog.groups[0];

/** Une section a sa grille si ses éléments ont chacun leur icône. */
function hasOwnIcons({ catalog }, section) {
  const entries = catalog.entries(section);
  const own = entries.filter(e => { const icon = catalog.icon(section, e.k); return icon && icon !== SECTION_ICON[section]; });
  return own.length > entries.length / 2;
}

/** Sections repliées. « nom » : repliée par l'utilisateur ; « !nom » : repliée d'office mais rouverte. */
export class FoldState {
  #keys = new Set(store.get('closed', []));

  isClosed(section, byDefault) { return this.#keys.has(section) || (byDefault && !this.#keys.has(`!${section}`)); }

  set(section, byDefault, closed) {
    this.#keys.delete(section);
    this.#keys.delete(`!${section}`);
    if (closed && !byDefault) this.#keys.add(section);
    if (!closed && byDefault) this.#keys.add(`!${section}`);
    store.set('closed', [...this.#keys]);
  }
}

// Une section terminée sans grille n'a plus rien à montrer : elle se replie.
const foldsByDefault = (ctx, section) => isComplete(tally(ctx.state.res[section])) && !hasOwnIcons(ctx, section);

function readFilters() {
  return { showDone: $('#showDone').checked, showNa: $('#showNa').checked, query: normalize($('#q').value.trim()), zone: $('#zone').value };
}

// ---------- Onglets et zones ----------
export function renderTabs(ctx) {
  const { i18n, catalog, state } = ctx;
  const tab = (id, label, count) => `<button type="button" class="tab" data-tab="${esc(id)}" >${esc(label)}${count ? `<small>${count}</small>` : ''}</button>`;
  const groups = catalog.groups.map(g => {
    const { done, total } = tally(g.sections.flatMap(s => state.res[s]));
    return tab(g.id, i18n.t(`group.${g.id}`), `${done}/${total}`);
  });
  setHtml($('#tabs'), [...groups, ...PANELS.map(id => tab(id, i18n.t(PANEL_TITLE[id])))].join(''));
}

/** Nombre d'éléments encore à faire dans une zone. */
export function remainingIn(ctx, zone) {
  return ctx.catalog.groups.flatMap(g => g.sections).reduce((sum, section) => sum + ctx.catalog.entries(section)
    .filter((e, i) => ['todo', 'partial'].includes(ctx.state.res[section][i][0]) && ctx.zones.of(section, e.k).includes(zone)).length, 0);
}

export function renderZones(ctx) {
  const { i18n } = ctx, chosen = $('#zone').value;
  const options = ZONES.map(id => ({ id, name: i18n.term(id), n: remainingIn(ctx, id) })).filter(z => z.n || z.id === chosen).sort((a, b) => a.name.localeCompare(b.name, i18n.lang));
  setHtml($('#zone'), `<option value="">${esc(i18n.t('zone.all'))}</option>${options.map(z => `<option value="${z.id}">${esc(i18n.t('zone.option', { name: z.name, n: z.n }))}</option>`).join('')}`);
  $('#zone').value = chosen;
}

// ---------- Éléments ----------
const pickAttributes = (ctx, section, key) => `data-section="${esc(section)}" data-key="${esc(key)}" aria-pressed="${ctx.selected?.section === section && ctx.selected.key === key}"`;

function rowHtml(ctx, section, entry, [status, detail]) {
  const { i18n, catalog } = ctx, why = blockedReason(ctx.state, section, entry.k);
  const shown = why ? 'blocked' : status === 'todo' ? (ctx.state.sectionPct[section] ? 'available' : '') : status;
  const fact = detail ? ` <span class="fact">${esc(i18n.t(detail))}</span>` : '';
  const reason = why ? ` <span class="why">${esc(i18n.t('blocked.need', { what: requirements(i18n, why) }))}</span>` : '';
  return `<button type="button" class="pick row ${status}" ${pickAttributes(ctx, section, entry.k)}>${soul(shown)}<span class="place">${img(catalog.icon(section, entry.k) ?? npcIcon(entry))}</span>
    <span><span class="name">${esc(i18n.name(section, entry.k))}<span class="sr-only"> (${esc(i18n.t(`status.${status}`))})</span></span><span class="more">${esc(i18n.hint(section, entry.k))}${fact}${reason}</span></span></button>`;
}

function iconHtml(ctx, section, entry) {
  const name = ctx.i18n.name(section, entry.k);
  return `<button type="button" class="pick charm" ${pickAttributes(ctx, section, entry.k)} title="${esc(name)}" aria-label="${esc(ctx.i18n.t('mark.done', { name }))}">${img(ctx.catalog.icon(section, entry.k) ?? SECTION_ICON[section])}</button>`;
}

function matches(ctx, filters, section, entry, detail) {
  if (filters.zone && !ctx.zones.of(section, entry.k).includes(filters.zone)) return false;
  if (!filters.query) return true;
  const { i18n } = ctx;
  return normalize(`${i18n.name(section, entry.k)} ${i18n.hint(section, entry.k)} ${detail ? i18n.t(detail) : ''}`).includes(filters.query);
}

/** Répartit les éléments visibles : lignes d'un côté, icônes de l'autre. */
function split(ctx, section, filters, previous) {
  const icons = hasOwnIcons(ctx, section) && !filters.showDone && !filters.query;
  const rows = [], owned = [];
  ctx.catalog.entries(section).forEach((entry, i) => {
    const result = ctx.state.res[section][i], [status, detail] = result;
    if (!matches(ctx, filters, section, entry, detail)) return;
    const fresh = previous && status === 'done' && previous[section]?.[i]?.[0] !== 'done' ? ' class="fresh"' : '';
    if (status === 'done' && icons && !filters.zone) owned.push(`<li${fresh}>${iconHtml(ctx, section, entry)}</li>`);
    else if (status === 'done' ? filters.showDone || filters.query : status !== 'na' || filters.showNa) rows.push(`<li${fresh}>${rowHtml(ctx, section, entry, result)}</li>`);
  });
  return { rows, owned };
}

function sectionHtml(ctx, section, filters, previous) {
  const { i18n, state, folds } = ctx;
  const { rows, owned } = split(ctx, section, filters, previous);
  const searching = filters.query || filters.zone;
  if (searching && !rows.length) return '';
  const count = tally(state.res[section]), complete = isComplete(count);
  const closed = !searching && folds.isClosed(section, foldsByDefault(ctx, section));
  const pct = state.sectionPct[section];
  // Le pourcentage n'est donné que s'il diffère du nombre d'éléments.
  const worth = pct && pct[1] !== count.total ? `${esc(i18n.t('grid.worth', { n: +pct[0].toFixed(2), max: +pct[1].toFixed(2) }))} ` : '';
  const body = rows.length || owned.length
    ? `${rows.length ? `<ul class="rows">${rows.join('')}</ul>` : ''}${owned.length ? `<ul class="owned-grid">${owned.join('')}</ul>` : ''}`
    : `<p class="empty">${esc(i18n.t(complete ? 'grid.complete' : 'grid.empty'))}</p>`;
  return `<section class="sec ${complete ? 'complete' : ''} ${closed ? 'closed' : ''}" data-section="${esc(section)}">
    <button type="button" class="sec-head" aria-expanded="${!closed}">${img(SECTION_ICON[section])}<h3>${esc(i18n.t(`section.${section}`))}</h3><span class="tally">${worth}<b>${count.done}</b> / ${count.total}</span><i class="fold"></i></button>
    <div class="sec-body">${body}</div></section>`;
}

function jumpHtml({ i18n, state }, section) {
  const count = tally(state.res[section]);
  return `<button type="button" class="jump ${isComplete(count) ? 'complete' : ''}" data-jump="${esc(section)}">${esc(i18n.t(`section.${section}`))}<small>${count.done}/${count.total}</small></button>`;
}

export function renderRegister(ctx, previous = null) {
  const filters = readFilters(), searching = !!(filters.query || filters.zone);
  const panel = PANELS.includes(ctx.tab) && !searching ? ctx.tab : null; // une recherche ramène au registre
  for (const tab of document.querySelectorAll('.tab')) tab.toggleAttribute('aria-current', !searching && tab.dataset.tab === ctx.tab);
  $('#register').hidden = !!panel;
  for (const id of PANELS) $(`#${id}`).hidden = id !== panel;
  if (panel) return;
  // Recherche et zone parcourent tous les onglets.
  const sections = searching ? ctx.catalog.groups.flatMap(g => g.sections) : currentGroup(ctx).sections;
  const html = sections.map(section => sectionHtml(ctx, section, filters, previous)).join('');
  setHtml($('#grid'), html || `<p class="empty">${esc(ctx.i18n.t('grid.noResult'))}</p>`);
  setHtml($('#jumps'), (searching ? [...document.querySelectorAll('#grid .sec')].map(s => s.dataset.section) : sections).map(s => jumpHtml(ctx, s)).join(''));
}

// ---------- Navigation ----------
export function clearFilters() {
  $('#q').value = '';
  $('#zone').value = '';
}

export function toggleSection(ctx, element) {
  const closed = !element.classList.contains('closed');
  ctx.folds.set(element.dataset.section, foldsByDefault(ctx, element.dataset.section), closed);
  element.classList.toggle('closed', closed);
  element.querySelector('.sec-head').setAttribute('aria-expanded', String(!closed));
}

/** Ouvre une section et s'y rend. */
export function jumpTo(ctx, section) {
  const onPage = () => $(`#grid .sec[data-section="${CSS.escape(section)}"]`);
  if ($('#register').hidden || !onPage()) {
    clearFilters();
    ctx.tab = ctx.catalog.groups.find(g => g.sections.includes(section)).id;
    store.set('tab', ctx.tab);
  }
  ctx.folds.set(section, foldsByDefault(ctx, section), false);
  renderTabs(ctx);
  renderRegister(ctx);
  onPage().scrollIntoView({ block: 'start' });
  onPage().querySelector('.sec-head').focus({ preventScroll: true });
}

/** Flèches : passe à l'élément voisin. */
export function neighbour(button, key) {
  const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[key];
  if (!step) return null;
  const all = [...document.querySelectorAll('#grid .pick')].filter(b => b.offsetParent);
  return all[all.indexOf(button) + step] ?? null;
}
