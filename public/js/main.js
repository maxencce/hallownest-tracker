// Démarrage de la page et liaison des événements.
import { api } from './api.js';
import { Catalog } from './catalog.js';
import { $, esc, installImageFallback, setHtml } from './dom.js';
import { GameDialog } from './game-dialog.js';
import { I18n, chooseLanguage, translatePage } from './i18n.js';
import { connectLive } from './live.js';
import { MapDialog } from './map-dialog.js';
import { store } from './store.js';
import { renderAbilities } from './views/abilities.js';
import { renderAdvice } from './views/advice.js';
import { renderCompletion } from './views/completion.js';
import { renderEssence } from './views/essence.js';
import { FoldState, renderGrid, renderTabs } from './views/grid.js';
import { announceGains } from './views/toasts.js';

// État partagé par les vues.
const ctx = { i18n: null, catalog: null, state: null, tab: store.get('tab', 'p112'), slot: store.get('slot', null), folds: new FoldState() };

const showError = text => setHtml($('#error'), text ? `<div class="error">${esc(text)}</div>` : '');

function renderSlots() {
  const { i18n, state } = ctx;
  setHtml($('#slot'), state.slots.map(s => {
    const label = [i18n.t('app.slot', { slot: s.slot }), s.pct !== null && `${s.pct} %`, s.playTime && i18n.duration(s.playTime)].filter(Boolean).join(' · ');
    return `<option value="${s.slot}" ${s.slot === state.slot ? 'selected' : ''}>${esc(label)}</option>`;
  }).join(''));
  $('#footReadOnly').textContent = i18n.t('footer.readOnly', { dir: state.saveDir });
}

function render(previous = null) {
  renderSlots();
  for (const view of [renderCompletion, renderAdvice, renderAbilities, renderEssence, renderTabs]) view(ctx);
  renderGrid(ctx, previous);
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
  translatePage(ctx.i18n);
  $('#lang').value = lang;
}

async function setupLanguages() {
  const { languages } = ctx.catalog;
  const names = new Intl.DisplayNames(undefined, { type: 'language' });
  const own = lang => new Intl.DisplayNames([lang], { type: 'language' }).of(lang) ?? names.of(lang);
  setHtml($('#lang'), languages.map(l => `<option value="${esc(l)}">${esc(own(l).replace(/^./, c => c.toUpperCase()))}</option>`).join(''));
  await setLanguage(chooseLanguage(languages, store.get('lang', null)));
}

function bindEvents(live, game) {
  const map = new MapDialog(ctx);
  document.addEventListener('click', e => {
    const button = e.target.closest('.li-map');
    if (button) map.open(button.dataset.section, button.dataset.key);
  });
  $('#tabs').addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    ctx.tab = button.dataset.tab;
    store.set('tab', ctx.tab);
    renderTabs(ctx);
    renderGrid(ctx);
  });
  $('#grid').addEventListener('click', e => {
    const head = e.target.closest('.sec-head');
    if (!head) return;
    const section = head.parentElement;
    const closed = ctx.folds.toggle(section.dataset.section, section.classList.contains('complete'));
    section.classList.toggle('closed', closed);
    head.setAttribute('aria-expanded', String(!closed));
  });
  $('#q').addEventListener('input', () => renderGrid(ctx));
  for (const id of ['showDone', 'showNa']) {
    $(`#${id}`).addEventListener('change', e => { store.set(id, e.target.checked); renderGrid(ctx); });
  }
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
  await setupLanguages();
  await loadState();
  const game = new GameDialog(ctx);
  bindEvents(connectLive(ctx, { onUpdate: loadState, onGame: () => game.refresh() }), game);
  await game.refresh();
}

start().catch(error => showError(ctx.i18n ? ctx.i18n.t('error.offline', { reason: error.message }) : error.message));
