// Petits outils d'affichage. Tout texte inséré en HTML passe par esc().
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const $ = selector => document.querySelector(selector);
export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ENTITIES[c]);

/** La CSP interdit les styles en ligne : largeur (data-w), position (data-x) en %, rang d'animation (data-i). */
export function setHtml(element, html) {
  element.innerHTML = html;
  for (const el of element.querySelectorAll('[data-w]')) el.style.width = `${el.dataset.w}%`;
  for (const el of element.querySelectorAll('[data-x]')) el.style.left = `${el.dataset.x}%`;
  for (const el of element.querySelectorAll('[data-i]')) el.style.setProperty('--i', el.dataset.i);
}

export const img = (id, cls = 'ic', alt = '') => (id ? `<img class="${cls}" src="/img/${esc(id)}.png" alt="${esc(alt)}" loading="lazy">` : '');
export const soul = status => `<i class="soul ${status}"></i>`;
export const ornament = () => '<img class="ornament" src="/ornament.svg" alt="">';

/** Icône neutre quand une image du jeu n'est pas installée. */
export function installImageFallback() {
  const FALLBACK = '/icon-fallback.svg';
  document.addEventListener('error', e => {
    const el = e.target;
    if (el instanceof HTMLImageElement && el.src.includes('/img/')) el.src = FALLBACK;
  }, true);
}

const bounded = value => Math.max(0, Math.min(100, value));
export const percent = (value, max) => (max ? bounded(value / max * 100) : 0);
export const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
