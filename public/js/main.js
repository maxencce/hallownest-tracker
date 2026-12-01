// Démarrage de la page et liaison des événements.
import { api } from './api.js';
import { Catalog } from './catalog.js';
import { $, esc, installImageFallback, setHtml } from './dom.js';
import { GameDialog } from './game-dialog.js';
import { I18n, chooseLanguage, translatePage } from './i18n.js';
import { connectLive } from './live.js';
import { MapDialog } from './map-dialog.js';
import { store } from './store.js';
import { renderAdvice } from './views/advice.js';
import { renderCharacter } from './views/character.js';
import { bindReadout, renderBelt, renderCompletion } from './views/completion.js';
import { DetailPanel } from './views/detail.js';
import { renderEssence } from './views/essence.js';
import { FoldState, PANELS, clearFilters, jumpTo, neighbour, remainingIn, renderRegister, renderTabs, renderZones, toggleSection } from './views/register.js';
import { announceGains } from './views/toasts.js';
import { ZoneIndex } from './zones.js';

// État partagé par les vues.
const ctx = {
  i18n: null, catalog: null, zones: null, state: null, selected: null,
  tab: store.get('tab', 'p112'), slot: store.get('slot', null), folds: new FoldState(),
  remainingIn: zone => remainingIn(ctx, zone),
};
const detail = new DetailPanel(ctx);

const showError = text => setHtml($('#error'), text ? `<p class="error">${esc(text)}</p>` : '');

function renderSlots() {
  const { i18n, state } = ctx;
  setHtml($('#slot'), state.slots.map(s => {
    const label = [i18n.t('app.slot', { slot: s.slot }), s.pct !== null && `${s.pct} %`, s.playTime && i18n.duration(s.playTime)].filter(Boolean).join(', ');
    return `<option value="${s.slot}" ${s.slot === state.slot ? 'selected' : ''}>${esc(label)}</option>`;
  }).join(''));
  $('#footReadOnly').textContent = i18n.t('footer.readOnly', { dir: state.saveDir });
}

function render(previous = null) {
  $('#main').hidden = $('#overview').hidden = false;
  renderSlots();
  renderCompletion(ctx, previous);
  for (const view of [renderAdvice, renderBelt, renderTabs, renderZones, renderCharacter, renderEssence]) view(ctx);
  renderRegister(ctx, previous);
  detail.render();
}

async function loadState() {
  const next = await api.state(ctx.slot);
  showError(next.error ? ctx.i18n.t(next.error) : '');
  if (!next.res) {
    if (ctx.slot !== null && next.slots?.length) { ctx.slot = null; store.set('slot', null); return loadState(); } // l'emplacement mémorisé n'existe plus
    return;
  }
  const previous = ctx.state?.slot === next.slot ? ctx.state.res : null;
  ctx.state = next;
  if (previous) announceGains(ctx, previous, next.res);
  render(previous);
}

async function setLanguage(lang) {
  ctx.i18n = new I18n(await api.locale(lang));
  ctx.zones = new ZoneIndex(ctx.i18n, ctx.catalog);
  translatePage(ctx.i18n);
  $('#lang').value = lang;
}

async function setupLanguages() {
  const { languages } = ctx.catalog;
  const own = lang => new Intl.DisplayNames([lang], { type: 'language' }).of(lang) ?? lang;
  setHtml($('#lang'), languages.map(l => `<option value="${esc(l)}">${esc(own(l).replace(/^./, c => c.toUpperCase()))}</option>`).join(''));
  await setLanguage(chooseLanguage(languages, store.get('lang', null)));
}

function openTab(id) {
  ctx.tab = id;
  store.set('tab', id);
  clearFilters();
  renderTabs(ctx);
  renderRegister(ctx);
  $(`[data-tab="${CSS.escape(id)}"]`).focus({ preventScroll: true });
  if ($('#bar').getBoundingClientRect().top <= 0) $('#main').scrollIntoView(); // on repart du haut de la liste
}

function showZone(zone) {
  $('#q').value = '';
  $('#zone').value = zone;
  renderRegister(ctx);
  $('#main').scrollIntoView();
}

function bindRegister() {
  document.addEventListener('click', e => {
    const jump = e.target.closest('[data-jump]'), zone = e.target.closest('[data-zone]');
    if (jump) jumpTo(ctx, jump.dataset.jump);
    if (zone) showZone(zone.dataset.zone);
  });
  $('#tabs').addEventListener('click', e => {
    const tab = e.target.closest('[data-tab]');
    if (tab) openTab(tab.dataset.tab);
  });
  $('#grid').addEventListener('click', e => {
    const pick = e.target.closest('.pick'), head = e.target.closest('.sec-head');
    if (pick) detail.select(pick.dataset.section, pick.dataset.key);
    if (head) toggleSection(ctx, head.parentElement);
  });
  $('#grid').addEventListener('keydown', e => {
    const next = e.target.matches('.pick') && neighbour(e.target, e.key);
    if (!next) return;
    e.preventDefault();
    next.focus();
    detail.select(next.dataset.section, next.dataset.key);
  });
  $('#q').addEventListener('input', () => renderRegister(ctx));
  $('#zone').addEventListener('change', () => renderRegister(ctx));
  for (const id of ['showDone', 'showNa']) $(`#${id}`).addEventListener('change', e => { store.set(id, e.target.checked); renderRegister(ctx); });
}

function bindShortcuts() {
  document.addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]')) return;
    if (e.key === '/' && !e.target.closest?.('input, select, textarea')) { e.preventDefault(); $('#q').focus(); }
    if (e.key !== 'Escape') return;
    if (e.target === $('#q') && $('#q').value) { $('#q').value = ''; renderRegister(ctx); } else if (detail.isOpen) detail.close();
  });
}

function bindEvents(live, game) {
  const map = new MapDialog(ctx);
  document.addEventListener('click', e => {
    const button = e.target.closest('.li-map');
    if (button) map.open(button.dataset.section, button.dataset.key);
  });
  bindRegister();
  bindShortcuts();
  bindReadout();
  $('#slot').addEventListener('change', e => { ctx.slot = +e.target.value; store.set('slot', ctx.slot); loadState().then(live.showText); });
  $('#lang').addEventListener('change', async e => {
    store.set('lang', e.target.value);
    await setLanguage(e.target.value);
    if (ctx.state) render();
    live.showText();
    game.refresh();
  });
}

async function start() {
  installImageFallback();
  for (const id of ['showDone', 'showNa']) $(`#${id}`).checked = store.get(id, false);
  ctx.catalog = new Catalog(await api.catalog());
  if (!PANELS.includes(ctx.tab) && !ctx.catalog.groups.some(g => g.id === ctx.tab)) ctx.tab = ctx.catalog.groups[0].id;
  await setupLanguages();
  await loadState();
  const game = new GameDialog(ctx);
  bindEvents(connectLive(ctx, { onUpdate: loadState, onGame: () => game.refresh() }), game);
  await game.refresh();
}

start().catch(error => showError(ctx.i18n ? ctx.i18n.t('error.offline', { reason: error.message }) : error.message));
