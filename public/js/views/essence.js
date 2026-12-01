import { $, esc, img, percent, setHtml } from '../dom.js';

const LAST_REWARD = 2400;

function rewardName(i18n, reward) {
  const name = reward.entry ? i18n.name(...reward.entry) : i18n.term(reward.id);
  return reward.p112 ? i18n.t('essence.p112', { name }) : name;
}

function trackHtml({ i18n }, plan) {
  const marks = plan.rewards.map((r, i) => `<div class="mk ${r.claimed ? 'claimed' : r.ready ? 'ready' : ''}" data-x="${percent(r.need, LAST_REWARD)}" title="${esc(rewardName(i18n, r))}">
    <span class="${i % 2 ? 'b' : 't'}">${r.need}${r.claimed ? ' ✓' : ''}</span></div>`).join('');
  return `<div class="track"><u data-w="${percent(plan.projected, LAST_REWARD)}"></u><i data-w="${percent(plan.essence, LAST_REWARD)}"></i>${marks}</div>`;
}

function rewardsHtml({ i18n }, plan) {
  const ready = plan.rewards.filter(r => r.ready), left = plan.rewards.filter(r => !r.claimed);
  const next = plan.next
    ? i18n.t('essence.next', { reward: rewardName(i18n, plan.next), need: plan.next.need, missing: plan.next.need - plan.essence })
    : i18n.t('essence.allReached');
  const rest = left.length ? i18n.t('essence.left', { list: left.map(r => `${r.need} ${rewardName(i18n, r)}`).join(' · ') }) : '';
  return `${ready.length ? `<div class="ess-ready">${img('npc_seer', 'npc')}${esc(i18n.t('essence.ready', { list: ready.map(r => rewardName(i18n, r)).join(', ') }))}</div>` : ''}
    <p class="sub">${esc(next)} ${esc(rest)}</p>`;
}

function sourceHtml({ i18n, catalog }, s) {
  const name = i18n.name(...s.entry).replace(/ \([^)]*\)$/, ''); // l'Essence de la racine est déjà affichée à droite
  return `<div>${img(s.icon ?? catalog.icon(...s.entry))}<span><span class="k">${esc(i18n.t(`essence.kind.${s.kind}`))}</span><br><b>${esc(name)}</b></span><span class="v">+${s.v}</span>
    <span class="h">${esc(i18n.hint(...s.entry))}</span>${s.blocked.length ? `<span class="blk">${esc(i18n.t('essence.blocked', { what: s.blocked.map(b => i18n.t(b)).join(' + ') }))}</span>` : ''}</div>`;
}

export function renderEssence(ctx) {
  const { i18n, state: { essence: plan } } = ctx;
  setHtml($('#ess'), `<div class="ess-head">${img('it_essence')}<h2>${esc(i18n.t('essence.title'))}</h2>
      <span class="big-ess">${esc(i18n.number(plan.essence))}</span><span class="sub">${esc(i18n.t('essence.summary', plan))}</span></div>
    ${trackHtml(ctx, plan)}${rewardsHtml(ctx, plan)}
    ${plan.sources.length ? `<div class="src">${plan.sources.map(s => sourceHtml(ctx, s)).join('')}</div>` : `<p class="sub">${esc(i18n.t('essence.noSource'))}</p>`}`);
}
