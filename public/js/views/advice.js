import { $, esc, img, setHtml, soul } from '../dom.js';
import { mapButton, needLabel, requirements } from './shared.js';

const TOTAL = 112;
const SHOWN = 4, SHOWN_TIPS = 2; // le reste se déplie : l'essentiel doit tenir dans le premier écran

/** Un objectif simple et un passage groupé chez un PNJ s'affichent de la même façon : on les ramène à une forme commune. */
function present(ctx, goal) {
  const { i18n, catalog } = ctx;
  if (!goal.trip) {
    return {
      icon: catalog.iconOrNpc(goal.sk, goal.k), name: i18n.name(goal.sk, goal.k), where: i18n.t(`section.${goal.sk}`),
      hint: i18n.hint(goal.sk, goal.k), items: '', map: options => mapButton(ctx, goal.sk, goal.k, options),
    };
  }
  const itemLabel = ({ sk, k, cost }) => (cost ? i18n.t('trip.cost', { name: i18n.name(sk, k), cost }) : i18n.name(sk, k));
  return {
    icon: goal.icon, name: i18n.t('trip.title', { npc: i18n.t(`npc.${goal.npc}`) }), where: i18n.t('trip.items', { n: goal.items.length }),
    hint: goal.items.map(itemLabel).join(', '), map: () => '',
    items: `<div class="trip-row">${goal.items.map(({ sk, k }) => img(catalog.icon(sk, k), 'ic', i18n.name(sk, k))).join('')}</div>`,
  };
}

function tipsHtml(i18n, tips) {
  if (!tips.length) return '';
  const list = items => `<ul class="tips">${items.map(t => `<li>${esc(i18n.t(t))}</li>`).join('')}</ul>`;
  const rest = tips.slice(SHOWN_TIPS);
  return `${list(tips.slice(0, SHOWN_TIPS))}${rest.length ? `<details class="more-tips"><summary class="link">${esc(i18n.t('next.tips', { n: rest.length }))}</summary>${list(rest)}</details>` : ''}`;
}

function nextHtml(ctx, advice) {
  const { i18n, state } = ctx;
  const heading = `<h2>${esc(i18n.t('next.title'))}</h2>`;
  if (!advice.next) {
    const key = state.stats.pct >= TOTAL ? 'next.allDone' : 'next.none';
    return `${heading}<p class="goal-name">${esc(i18n.t(key))}</p><p class="goal-hint">${esc(i18n.t(`${key}Hint`))}</p>`;
  }
  const goal = advice.next, view = present(ctx, goal);
  const facts = [goal.det ? `<p class="soft">${esc(i18n.t(goal.det))}</p>` : '',
    ...goal.need.map(n => `<p class="missing">${esc(i18n.t('next.missing', { what: needLabel(i18n, n) }))}</p>`)].join('');
  const action = view.map({ cls: 'action', label: 'map.open' });
  return `${heading}<div class="now-body">
    <div class="lantern">${img(view.icon, 'big')}</div>
    <div><p class="goal-name">${esc(view.name)}</p><p class="goal-where">${esc(view.where)}</p>${view.items}
      <p class="goal-hint">${esc(view.hint)}</p>
      ${facts ? `<div class="goal-facts">${facts}</div>` : ''}
      ${action ? `<p class="goal-actions">${action}</p>` : ''}
      ${tipsHtml(i18n, advice.tips)}</div></div>`;
}

function thenItem(ctx, goal) {
  const { i18n } = ctx, view = present(ctx, goal);
  const end = /[.!?]$/.test(view.hint) ? '' : '.';
  const facts = goal.det ? `${end} ${esc(i18n.t(goal.det))}.` : '';
  const need = goal.need.length ? ` <span class="missing">${esc(i18n.t('next.missing', { what: goal.need.map(n => needLabel(i18n, n)).join(', ') }))}.</span>` : '';
  return `<li>${img(view.icon) || '<span class="ic"></span>'}<span class="name">${esc(view.name)}</span>${view.map()}<p class="soft">${esc(view.hint)}${facts}${need}</p></li>`;
}

function thenHtml(ctx, goals) {
  if (!goals.length) return `<p class="soft">${esc(ctx.i18n.t('then.none'))}</p>`;
  const items = goals.map(g => thenItem(ctx, g)), rest = items.slice(SHOWN);
  return `<ol>${items.slice(0, SHOWN).join('')}</ol>
    ${rest.length ? `<details class="rest"><summary class="link">${esc(ctx.i18n.t('then.more', { n: rest.length }))}</summary><ol>${rest.join('')}</ol></details>` : ''}`;
}

function blockedHtml(ctx, blocked) {
  const { i18n } = ctx;
  if (!blocked.length) return '';
  const items = blocked.map(b => `<li>${soul('blocked')}<span class="name">${esc(i18n.name(b.sk, b.k))}</span>${mapButton(ctx, b.sk, b.k)}
    <p class="soft">${esc(i18n.t('blocked.need', { what: requirements(i18n, b.why) }))}</p></li>`);
  return `<details class="locked"><summary>${esc(i18n.t('blocked.title', { n: blocked.length }))}</summary><ul>${items.join('')}</ul></details>`;
}

export function renderAdvice(ctx) {
  const { advice } = ctx.state;
  const open = ['#then .rest', '#then .locked', '#next .more-tips'].filter(q => $(q)?.open); // garde les listes ouvertes quand une sauvegarde arrive
  setHtml($('#next'), nextHtml(ctx, advice));
  setHtml($('#then'), `<h2>${esc(ctx.i18n.t('then.title'))}</h2>${thenHtml(ctx, advice.then)}${blockedHtml(ctx, advice.blocked)}`);
  for (const q of open) { const list = $(q); if (list) list.open = true; }
}
