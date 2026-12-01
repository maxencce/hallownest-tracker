// Fenêtre « carte » : images du wiki, la plus pertinente en premier.
import { api } from './api.js';
import { $, esc, setHtml } from './dom.js';

export class MapDialog {
  #ctx; #dialog = $('#map'); #body = $('#mapBody'); #images = []; #request = 0;

  constructor(ctx) {
    this.#ctx = ctx;
    $('#mapClose').addEventListener('click', () => this.#dialog.close());
    this.#dialog.addEventListener('click', e => {
      if (e.target === this.#dialog) this.#dialog.close(); // clic hors de la fenêtre
      const thumb = e.target.closest('.thumbs button');
      if (thumb) this.#show(+thumb.dataset.n);
    });
  }

  async open(section, key) {
    const { i18n, catalog } = this.#ctx;
    const request = ++this.#request;
    $('#mapTitle').textContent = i18n.name(section, key);
    $('#mapHint').textContent = i18n.hint(section, key);
    $('#mapLink').href = catalog.wikiUrl(section, key);
    this.#message(i18n.t('map.loading'));
    if (!this.#dialog.open) this.#dialog.showModal();
    try {
      const { images, error } = await api.wiki(section, key);
      if (request !== this.#request) return; // une autre carte a été demandée entre-temps
      if (error) return this.#message(i18n.t(error), 'error');
      this.#images = images;
      this.#render();
    } catch (error) {
      if (request === this.#request) this.#message(i18n.t('error.offline', { reason: error.message }), 'error');
    }
  }

  #message(text, cls = 'soft') { setHtml(this.#body, `<p class="${cls}">${esc(text)}</p>`); }

  #render() {
    if (!this.#images.length) return this.#message(this.#ctx.i18n.t('map.none'));
    const thumbs = this.#images.map((im, n) => `<button type="button" data-n="${n}" title="${esc(im.cap)}"><img src="${esc(im.thumb)}" loading="lazy" alt="" referrerpolicy="no-referrer"></button>`).join('');
    setHtml(this.#body, `<figure></figure>${this.#images.length > 1 ? `<div class="thumbs">${thumbs}</div>` : ''}`);
    this.#show(0);
  }

  #show(n) {
    const image = this.#images[n];
    if (!image) return;
    setHtml(this.#body.querySelector('figure'), `<img src="${esc(image.src)}" alt="${esc(image.cap)}" referrerpolicy="no-referrer"><figcaption>${esc(image.cap)}</figcaption>`);
    this.#body.querySelectorAll('.thumbs button').forEach((b, i) => b.classList.toggle('on', i === n));
  }
}
