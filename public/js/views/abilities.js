import { $, esc, img, setHtml } from '../dom.js';

const worth = a => a.unlocks.length + a.pct;

function missingCard({ i18n }, a) {
  const unlocks = a.unlocks.length ? i18n.t('abilities.unlocks', { n: a.unlocks.length, list: a.unlocks.map(([sk, k]) => i18n.name(sk, k)).join(', ') }) : '';
  return `<div class="ab">
    <div class="ab-top">${img(a.img)}<b>${esc(i18n.term(a.id))}</b>${a.pct ? `<span class="pctv">+${a.pct} %</span>` : ''}<span class="kind">${esc(i18n.t(`ability.kind.${a.kind}`))}</span></div>
    <p>${esc(i18n.t(`ability.where.${a.id}`))}</p>
    ${a.need ? `<p class="prog">${esc(i18n.t(a.need))}</p>` : ''}
    ${unlocks ? `<p class="unl">${esc(unlocks)}</p>` : ''}</div>`;
}

export function renderAbilities(ctx) {
  const { i18n, state: { abilities } } = ctx;
  const missing = abilities.filter(a => !a.has).sort((a, b) => worth(b) - worth(a));
  const owned = abilities.filter(a => a.has);
  const summary = missing.length ? i18n.t('abilities.missing', { n: missing.length, owned: owned.length, total: abilities.length }) : i18n.t('abilities.all');
  const hints = owned.filter(a => a.hint);
  setHtml($('#abil'), `<div class="abil-head"><h2>${esc(i18n.t('abilities.title'))}</h2><span class="sub">${esc(summary)}</span></div>
    ${missing.length ? `<div class="abil-list">${missing.map(a => missingCard(ctx, a)).join('')}</div>` : ''}
    <div class="owned">${owned.map(a => `<span class="tag" title="${esc(a.hint ? i18n.t(a.hint) : i18n.t(`ability.kind.${a.kind}`))}">${img(a.img, 'tag-ic')}${esc(i18n.term(a.id))}${a.hint ? ' ⚠' : ''}</span>`).join('')}</div>
    ${hints.map(a => `<p class="sub spaced">⚠ ${esc(i18n.term(a.id))} : ${esc(i18n.t(a.hint))}</p>`).join('')}`);
}
