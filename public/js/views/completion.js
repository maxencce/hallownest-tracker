import { $, esc, img, ornament, setHtml, soul } from '../dom.js';
import { completionMarks } from '../marks.js';
import { zoneOfGame } from '../zones.js';

const STORY = 'endings';
let played = false; // l'allumage des âmes ne se joue qu'une fois

function markLabel({ i18n }, mark) {
  if (mark.size) return i18n.t('mark.pieces', { name: i18n.t(`section.${mark.section}`), n: mark.have, max: mark.size });
  return i18n.t(`mark.${mark.status}`, { name: i18n.name(mark.section, mark.key) });
}

const isNew = (previous, catalog, mark) => {
  if (!previous || mark.status !== 'done' || !mark.key) return false;
  const i = catalog.entries(mark.section).findIndex(e => e.k === mark.key);
  return previous[mark.section]?.[i]?.[0] !== 'done';
};

function soulsHtml(ctx, groups, previous) {
  let index = 0;
  return groups.map(marks => {
    const { section } = marks[0];
    const done = marks.filter(m => m.status === 'done').length;
    const label = ctx.i18n.t('mark.group', { name: ctx.i18n.t(`section.${section}`), n: done, max: marks.length });
    const souls = marks.map(m => `<i class="soul ${m.status}${isNew(previous, ctx.catalog, m) ? ' fresh' : ''}" data-i="${index++}" data-label="${esc(markLabel(ctx, m))}"></i>`);
    return `<button type="button" data-jump="${esc(section)}" data-label="${esc(label)}" aria-label="${esc(label)}">${souls.join('')}</button>`;
  }).join('');
}

/** Légende affichée quand rien n'est survolé : ce qu'il manque, et si c'est faisable. */
function legendHtml({ i18n }, groups) {
  const marks = groups.flat();
  const count = (...statuses) => marks.filter(m => statuses.includes(m.status)).length;
  if (marks.every(m => m.status === 'done')) return esc(i18n.t('completion.complete'));
  return [['available', count('available', 'partial')], ['blocked', count('blocked', 'na')]].filter(([, n]) => n)
    .map(([status, n]) => `<span class="key">${soul(status)}${esc(i18n.t(`completion.${status}`, { n }))}</span>`).join('');
}

function notes({ i18n }, stats) {
  return [
    stats.gamePct !== Math.floor(stats.pct) && i18n.t('completion.pending', { pct: stats.gamePct }),
    stats.steelSoul && `${i18n.term('STEEL_SOUL')}.`,
  ].filter(Boolean).join(' ');
}

/** Les étapes de la fin du jeu, au-delà du 112 % : une âme chacune. */
function storyHtml({ i18n, catalog, state }) {
  if (!state.res[STORY]) return '';
  const blocked = new Set(state.advice.blocked.filter(b => b.sk === STORY).map(b => b.k));
  const steps = catalog.entries(STORY).map((entry, i) => {
    const [status] = state.res[STORY][i];
    const shown = status === 'done' ? 'done' : blocked.has(entry.k) ? 'blocked' : 'available';
    return `<li>${soul(shown)}${esc(i18n.name(STORY, entry.k))}</li>`;
  });
  const label = i18n.t('story.label', { list: catalog.entries(STORY).map((e, i) => `${i18n.name(STORY, e.k)} (${i18n.t(`status.${state.res[STORY][i][0]}`)})`).join(', ') });
  return `<button type="button" class="story" data-jump="${STORY}" aria-label="${esc(label)}"><span>${esc(i18n.t('story.title'))}</span><ul>${steps.join('')}</ul></button>`;
}

export function renderCompletion(ctx, previous) {
  const { i18n, state: { stats } } = ctx;
  const groups = completionMarks(ctx.catalog, ctx.state);
  setHtml($('#completion'), `${ornament()}<p class="count" aria-label="${esc(i18n.t('completion.count', { pct: stats.pct }))}">${esc(stats.pct % 1 ? stats.pct.toFixed(1) : stats.pct)}</p>
    <div class="souls ${played ? '' : 'intro'}">${soulsHtml(ctx, groups, previous)}</div>
    <p class="readout"><span class="legend">${legendHtml(ctx, groups)}</span><span class="hovered" hidden></span></p>
    ${storyHtml(ctx)}
    <p class="completion-note">${esc(notes(ctx, stats))}</p>`);
  played = true;
}

/** Survol ou focus d'une âme : son nom remplace la légende. */
export function bindReadout() {
  const root = $('#completion');
  const show = label => {
    const [legend, hovered] = ['.legend', '.hovered'].map(q => root.querySelector(q));
    if (!legend) return;
    hovered.textContent = label ?? '';
    hovered.hidden = !label;
    legend.hidden = !!label;
  };
  const read = e => show(e.target.closest('[data-label]')?.dataset.label);
  for (const type of ['pointerover', 'focusin']) root.addEventListener(type, read);
  for (const type of ['pointerleave', 'focusout']) root.addEventListener(type, () => show(null));
}

/** Ce qu'on a sur soi, et ce qu'il reste autour. */
export function renderBelt(ctx) {
  const { i18n, state: { stats: s } } = ctx;
  const carried = [['it_geo', i18n.number(s.geo), 'stat.geo'], ['it_essence', i18n.number(s.essence), 'stat.essence'], ['it_ore', s.ore, 'stat.ore'],
    ['it_simplekey', s.simpleKeys, 'stat.simpleKeys'], ['pin_grub', `${s.grubs} / 46`, 'stat.grubs'], ['pin_bench', i18n.duration(s.playTime), 'stat.playTime']];
  const zone = zoneOfGame(s.zone);
  const left = zone ? ctx.remainingIn(zone) : 0;
  const here = !zone ? (s.zone ? esc(i18n.t('zone.last', { zone: i18n.zone(s.zone) })) : '')
    : left ? `<button type="button" class="action" data-zone="${zone}">${esc(i18n.t('zone.here', { zone: i18n.term(zone), n: left }))}</button>`
      : esc(i18n.t('zone.hereDone', { zone: i18n.term(zone) }));
  setHtml($('#belt'), `<ul>${carried.map(([icon, value, label]) => `<li title="${esc(i18n.t(label))}">${img(icon, 'ic', i18n.t(label))}${esc(value)}</li>`).join('')}</ul><p class="here">${here}</p>`);
}
