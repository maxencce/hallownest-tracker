import { $, esc, img, setHtml } from '../dom.js';

const worth = a => a.unlocks.length + a.pct;

function statsHtml(i18n, s) {
  const geo = [i18n.t('stat.geo'), s.shadeGeo && i18n.t('stat.geoShade', { n: s.shadeGeo }), s.bank && i18n.t('stat.geoBank', { n: s.bank })].filter(Boolean).join(', ');
  const list = [
    [i18n.duration(s.playTime), i18n.t('stat.playTime'), 'pin_bench'],
    [i18n.number(s.geo), geo, 'it_geo'],
    [i18n.number(s.essence), i18n.t('stat.essence'), 'it_essence'],
    [s.masks, i18n.t('stat.masks'), 'it_mask'],
    [`${s.soulVessels} / 3`, i18n.t('stat.vessels'), 'it_vessel'],
    [`${s.notches} / 11`, i18n.t('stat.notches'), 'it_notch'],
    [`${s.charmsOwned} / 40`, i18n.t('stat.charms'), 'it_charm'],
    [`${s.nail} / 4`, i18n.t('stat.nail', { damage: s.nailDamage }), `nail${s.nail}`],
    [s.ore, i18n.t('stat.ore'), 'it_ore'],
    [`${s.grubs} / 46`, i18n.t('stat.grubs'), 'pin_grub'],
    [`${s.journal[0]} / ${s.journal[2]}`, i18n.t('stat.journal'), 'it_journalhunter'],
    [i18n.number(s.relics.geo), i18n.t('stat.relics', s.relics), 'npc_lemm'],
  ];
  return `<dl class="stats">${list.map(([value, label, icon]) => `<div class="stat">${img(icon)}<dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
}

function missingItem({ i18n }, a) {
  const unlocks = a.unlocks.length ? i18n.t('abilities.unlocks', { n: a.unlocks.length, list: a.unlocks.map(([sk, k]) => i18n.name(sk, k)).join(', ') }) : '';
  const kind = [i18n.t(`ability.kind.${a.kind}`), a.pct && i18n.t('abilities.worth', { n: a.pct })].filter(Boolean).join(', ');
  return `<li>${img(a.img)}<span class="name">${esc(i18n.term(a.id))}</span><span class="worth">${esc(kind)}</span>
    <p class="soft">${esc(i18n.t(`ability.where.${a.id}`))}${a.need ? ` ${esc(i18n.t(a.need))}.` : ''}</p>
    ${unlocks ? `<p class="fine">${esc(unlocks)}</p>` : ''}</li>`;
}

function abilitiesHtml(ctx) {
  const { i18n, state: { abilities } } = ctx;
  const missing = abilities.filter(a => !a.has).sort((a, b) => worth(b) - worth(a));
  const owned = abilities.filter(a => a.has);
  const text = missing.length ? i18n.t('abilities.missing', { n: missing.length, owned: owned.length, total: abilities.length }) : i18n.t('abilities.all');
  const hints = owned.filter(a => a.hint).map(a => `<p class="missing">${esc(i18n.t('abilities.hint', { name: i18n.term(a.id), hint: i18n.t(a.hint) }))}</p>`);
  return `<h2>${esc(i18n.t('abilities.title'))}</h2><p class="soft">${esc(text)}</p>${hints.join('')}
    ${missing.length ? `<ul class="ability-list">${missing.map(a => missingItem(ctx, a)).join('')}</ul>` : ''}
    <ul class="owned">${owned.map(a => `<li title="${esc(i18n.t(`ability.kind.${a.kind}`))}">${img(a.img)}${esc(i18n.term(a.id))}</li>`).join('')}</ul>`;
}

export function renderCharacter(ctx) {
  const { i18n, state: { stats } } = ctx;
  const place = [stats.zone && i18n.t('zone.last', { zone: i18n.zone(stats.zone) }), i18n.t('completion.version', { version: stats.version })].filter(Boolean).join(' ');
  setHtml($('#character'), `<h2>${esc(i18n.t('stats.title'))}</h2><p class="soft">${esc(place)}</p>${statsHtml(i18n, stats)}${abilitiesHtml(ctx)}`);
}
