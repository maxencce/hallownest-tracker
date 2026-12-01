import { $, esc, img, percent, setHtml, soul } from '../dom.js';
import { requirements } from './shared.js';

const LAST_REWARD = 2400;

function rewardName(i18n, reward) {
  const name = reward.entry ? i18n.name(...reward.entry) : i18n.term(reward.id);
  return reward.p112 ? i18n.t('essence.p112', { name }) : name;
}

function trackHtml({ i18n }, plan) {
  const marks = plan.rewards.map((r, i) => `<div class="mk ${r.claimed ? 'claimed' : r.ready ? 'ready' : ''}" data-x="${percent(r.need, LAST_REWARD)}" title="${esc(rewardName(i18n, r))}">
    ${soul('')}<span class="${i % 2 ? 'b' : 't'}">${r.need}</span></div>`).join('');
  return `<div class="track"><u data-w="${percent(plan.projected, LAST_REWARD)}"></u><i data-w="${percent(plan.essence, LAST_REWARD)}"></i>${marks}</div>`;
}

function rewardsHtml({ i18n }, plan) {
  const ready = plan.rewards.filter(r => r.ready), left = plan.rewards.filter(r => !r.claimed);
  const next = plan.next
    ? i18n.t('essence.next', { reward: rewardName(i18n, plan.next), need: plan.next.need, missing: plan.next.need - plan.essence })
    : left.length ? '' : i18n.t('essence.allReached');
  const list = left.map(r => `<li>${esc(i18n.t('essence.reward', { name: rewardName(i18n, r), need: r.need }))}</li>`).join('');
  return `${ready.length ? `<p class="essence-ready">${esc(i18n.t('essence.ready', { list: ready.map(r => rewardName(i18n, r)).join(', ') }))}</p>` : ''}
    <p class="soft">${esc(next)}</p>
    ${left.length ? `<details class="sources rewards-left"><summary>${esc(i18n.t('essence.left', { n: left.length }))}</summary><ul class="rewards">${list}</ul></details>` : ''}`;
}

function sourceHtml({ i18n, catalog }, s) {
  const name = i18n.name(...s.entry).replace(/ \([^)]*\)$/, ''); // l'Essence de la racine est déjà affichée à droite
  return `<li>${img(s.icon ?? catalog.icon(...s.entry))}<span class="name">${esc(name)}</span><span class="gain">+${s.v}</span>
    ${s.kind === 'root' ? '' : `<p class="fine">${esc(i18n.t(`essence.kind.${s.kind}`))}</p>`}
    <p class="soft">${esc(i18n.hint(...s.entry))}</p>${s.blocked.length ? `<p class="missing">${esc(i18n.t('essence.blocked', { what: requirements(i18n, s.blocked) }))}</p>` : ''}</li>`;
}

export function renderEssence(ctx) {
  const { i18n, state: { essence: plan } } = ctx;
  const open = $('#essence .places')?.open ?? true, left = $('#essence .rewards-left')?.open ?? false;
  const sources = plan.sources.length
    ? `<details class="sources places" ${open ? 'open' : ''}><summary>${esc(i18n.t('essence.sources', { n: plan.sources.length }))}</summary><ul>${plan.sources.map(s => sourceHtml(ctx, s)).join('')}</ul></details>`
    : `<p class="soft">${esc(i18n.t('essence.noSource'))}</p>`;
  setHtml($('#essence'), `<h2>${esc(i18n.t('essence.title'))}</h2>
    <p class="soft"><span class="essence-total">${esc(i18n.number(plan.essence))}</span> ${esc(i18n.t('essence.summary', plan))}</p>
    ${trackHtml(ctx, plan)}${rewardsHtml(ctx, plan)}${sources}`);
  if (left && $('#essence .rewards-left')) $('#essence .rewards-left').open = true;
}
