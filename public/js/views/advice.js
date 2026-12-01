import { $, esc, img, setHtml } from '../dom.js';
import { mapButton, needLabel } from './shared.js';

const TOTAL = 112;

/** Un objectif simple et un passage groupé chez un PNJ s'affichent de la même façon : on les ramène à une forme commune. */
function present(ctx, goal) {
  const { i18n, catalog } = ctx;
  if (!goal.trip) {
    return {
      icon: catalog.iconOrNpc(goal.sk, goal.k), name: i18n.name(goal.sk, goal.k), where: i18n.t(`section.${goal.sk}`),
      hint: i18n.hint(goal.sk, goal.k), map: mapButton(ctx, goal.sk, goal.k), icons: '',
    };
  }
  const itemLabel = ({ sk, k, cost }) => (cost ? i18n.t('trip.cost', { name: i18n.name(sk, k), cost }) : i18n.name(sk, k));
  return {
    icon: goal.icon, name: i18n.t('trip.title', { npc: i18n.t(`npc.${goal.npc}`) }), where: i18n.t('trip.items', { n: goal.items.length }),
    hint: goal.items.map(itemLabel).join(' · '), map: '',
    icons: `<div class="trip-row">${goal.items.map(({ sk, k }) => img(catalog.icon(sk, k), 'ic', i18n.name(sk, k))).join('')}</div>`,
  };
}

function nextHtml(ctx, advice) {
  const { i18n, state } = ctx;
  if (!advice.next) {
    const key = state.stats.pct >= TOTAL ? 'next.allDone' : 'next.none';
    return `<div class="kicker">${esc(i18n.t('next.title'))}</div><h2>${esc(i18n.t(key))}</h2><p class="hint">${esc(i18n.t(`${key}Hint`))}</p>`;
  }
  const goal = advice.next, view = present(ctx, goal);
  const chips = [goal.det ? `<span class="chip">${esc(i18n.t(goal.det))}</span>` : '',
    ...goal.need.map(n => `<span class="chip need">${esc(i18n.t('next.missing', { what: needLabel(i18n, n) }))}</span>`)].join('');
  return `${img(view.icon, 'big')}<div class="kicker">${esc(i18n.t('next.title'))}</div>
    <h2>${esc(view.name)}</h2><div class="where">${esc(view.where)}${view.map}</div>${view.icons}
    <p class="hint">${esc(view.hint)}</p>
    ${chips ? `<div class="chips">${chips}</div>` : ''}
    ${advice.tips.length ? `<div class="tips">${advice.tips.map(t => `<p>${esc(i18n.t(t))}</p>`).join('')}</div>` : ''}`;
}

function thenItem(ctx, goal) {
  const { i18n } = ctx, view = present(ctx, goal);
  const details = [view.hint, goal.det && i18n.t(goal.det), goal.need.length && i18n.t('then.missing', { what: goal.need.map(n => needLabel(i18n, n)).join(', ') })].filter(Boolean);
  return `<li>${img(view.icon, 'ic then-ic') || '<span class="then-ic"></span>'}<span>${esc(view.name)}</span>${view.map || '<span></span>'}<span class="s">${esc(details.join(' — '))}</span></li>`;
}

function blockedHtml(ctx, blocked) {
  const { i18n } = ctx;
  if (!blocked.length) return '';
  const items = blocked.map(b => `<li>${esc(i18n.name(b.sk, b.k))} — <em>${esc(i18n.t('blocked.need', { what: b.why.map(w => i18n.t(w)).join(' + ') }))}</em>${mapButton(ctx, b.sk, b.k)}</li>`);
  return `<details class="blocked"><summary>${esc(i18n.t('blocked.title', { n: blocked.length }))}</summary><ul>${items.join('')}</ul></details>`;
}

export function renderAdvice(ctx) {
  const { advice } = ctx.state;
  const open = $('#then details')?.open; // garde la liste ouverte quand une sauvegarde arrive
  setHtml($('#next'), nextHtml(ctx, advice));
  const list = advice.then.length ? `<ol>${advice.then.map(g => thenItem(ctx, g)).join('')}</ol>` : `<p class="sub">${esc(ctx.i18n.t('then.none'))}</p>`;
  setHtml($('#then'), `<div class="kicker">${esc(ctx.i18n.t('then.title'))}</div>${list}${blockedHtml(ctx, advice.blocked)}`);
  if (open && $('#then details')) $('#then details').open = true;
}
