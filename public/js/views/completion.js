import { $, esc, img, percent, setHtml } from '../dom.js';

const TOTAL = 112;
const ENDINGS = ['hollowKnight', 'voidHeart', 'radiance'];

function completionHtml({ i18n }, stats) {
  const pending = stats.gamePct !== Math.floor(stats.pct);
  const endings = ENDINGS.map(id => `<span class="tag ${stats.endings[id] ? 'ok' : ''}">${stats.endings[id] ? '✓ ' : ''}${esc(i18n.t(`ending.${id}`))}</span>`).join('');
  return `<div class="kicker">${esc(i18n.t('completion.title'))}</div>
    <div class="pct">${esc(stats.pct % 1 ? stats.pct.toFixed(1) : stats.pct)}<span> / ${TOTAL} %</span></div>
    <div class="bar"><i data-w="${percent(stats.pct, TOTAL)}"></i></div>
    <div class="sub">${esc(i18n.t(pending ? 'completion.pending' : 'completion.game', { pct: stats.gamePct }))}<br>
      ${esc(i18n.t('completion.zone', { zone: i18n.zone(stats.zone) || '—', version: stats.version }))}${stats.steelSoul ? ` · <b class="steel">${esc(i18n.term('STEEL_SOUL'))}</b>` : ''}</div>
    <div class="endings">${endings}</div>`;
}

function statList(i18n, s) {
  const geo = [i18n.t('stat.geo'), s.shadeGeo && `(${i18n.t('stat.geoShade', { n: s.shadeGeo })})`, s.bank && `(${i18n.t('stat.geoBank', { n: s.bank })})`].filter(Boolean).join(' ');
  return [
    ['', i18n.duration(s.playTime), i18n.t('stat.playTime'), 'pin_bench'],
    ['geo', i18n.number(s.geo), geo, 'it_geo'],
    ['ess', i18n.number(s.essence), i18n.t('stat.essence'), 'it_essence'],
    ['', s.masks, i18n.t('stat.masks'), 'it_mask'],
    ['', `${s.soulVessels} / 3`, i18n.t('stat.vessels'), 'it_vessel'],
    ['', `${s.notches} / 11`, i18n.t('stat.notches'), 'it_notch'],
    ['', `${s.charmsOwned} / 40`, i18n.t('stat.charms'), 'it_charm'],
    ['', i18n.t('stat.nailValue', { n: s.nail, damage: s.nailDamage }), i18n.t('stat.nail'), `nail${s.nail}`],
    ['', s.ore, i18n.t('stat.ore'), 'it_ore'],
    ['life', `${s.grubs} / 46`, i18n.t('stat.grubs'), 'pin_grub'],
    ['', `${s.journal[0]} / ${s.journal[2]}`, i18n.t('stat.journal'), 'it_journalhunter'],
    ['geo', i18n.number(s.relics.geo), i18n.t('stat.relics', s.relics), 'npc_lemm'],
  ];
}

export function renderCompletion(ctx) {
  const { stats } = ctx.state;
  setHtml($('#completion'), completionHtml(ctx, stats));
  setHtml($('#stats'), statList(ctx.i18n, stats)
    .map(([cls, value, label, icon]) => `<div class="stat ${cls}">${img(icon)}<div><b>${esc(value)}</b><span>${esc(label)}</span></div></div>`).join(''));
}
