// Traduction. Le serveur envoie des messages neutres ({ m: clé, p: paramètres }) que cette classe met en mots.
import { $ } from './dom.js';

const PARAM = /\{([a-z]\w*)\}/g;

export class I18n {
  #locale; #plural;

  constructor(locale) {
    this.#locale = locale;
    this.#plural = new Intl.PluralRules(locale.lang);
  }

  get lang() { return this.#locale.lang; }

  /** t('clé', { n: 3 }), t({ m, p }), t({ term }), t({ entry }) ou une valeur simple. */
  t(message, params) {
    if (typeof message === 'string') return this.#format(message, params);
    return this.#value(message);
  }

  term(id) { return this.#locale.terms[id] ?? id; }
  zone(id) { return this.#locale.terms[`ZONE_${id}`] ?? id ?? ''; }
  name(section, key) { return this.#locale.entries[section]?.[key]?.[0] ?? key; }
  hint(section, key) { return this.#locale.entries[section]?.[key]?.[1] ?? ''; }
  number(value) { return value.toLocaleString(this.lang); }

  duration(seconds) { return `${Math.floor(seconds / 3600)} h ${String(Math.floor(seconds / 60) % 60).padStart(2, '0')}`; }

  ago(time) {
    const minutes = Math.round((Date.now() - time) / 60_000), hours = Math.round(minutes / 60);
    if (minutes < 1) return this.t('ago.now');
    if (minutes < 60) return this.t('ago.minutes', { n: minutes });
    return hours < 48 ? this.t('ago.hours', { n: hours }) : this.t('ago.days', { n: Math.round(hours / 24) });
  }

  #format(key, params = {}) {
    let text = this.#locale.ui[key];
    if (text === undefined) return key;
    if (typeof text === 'object') text = text[this.#plural.select(params.n ?? 0)] ?? text.other;
    return text.replace(PARAM, (match, name) => (name in params ? this.#value(params[name]) : match));
  }

  #value(value) {
    if (Array.isArray(value)) return value.map(v => this.#listItem(v)).join(' ; ');
    if (value === null || typeof value !== 'object') return String(value ?? '');
    if (value.term) return this.term(value.term);
    if (value.entry) return this.name(...value.entry);
    return this.#format(value.m, value.p);
  }

  #listItem(value) {
    if (!value?.entry) return this.#value(value);
    const hint = this.hint(...value.entry).replace(/\.$/, '');
    return hint ? `${this.name(...value.entry)} (${hint})` : this.name(...value.entry);
  }
}

/** Textes fixes de la page : data-t, data-t-title, data-t-placeholder. */
export function translatePage(i18n) {
  document.documentElement.lang = i18n.lang;
  document.title = i18n.t('app.title');
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = i18n.t(el.dataset.t);
  for (const el of document.querySelectorAll('[data-t-title]')) { el.title = i18n.t(el.dataset.tTitle); el.setAttribute('aria-label', el.title); }
  for (const el of document.querySelectorAll('[data-t-placeholder]')) { el.placeholder = i18n.t(el.dataset.tPlaceholder); el.setAttribute('aria-label', el.placeholder); }
  $('#liveText').textContent = i18n.t('live.connecting');
}

export function chooseLanguage(available, saved, preferred = navigator.languages) {
  const wanted = [saved, ...preferred.map(l => l.slice(0, 2).toLowerCase()), 'en'];
  return wanted.find(l => available.includes(l)) ?? available[0];
}
