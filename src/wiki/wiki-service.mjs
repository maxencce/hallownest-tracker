// Images d'une page, de la plus pertinente à la moins pertinente pour un élément donné.
import { extractImages, isDisambiguation, pageFor } from './parser.mjs';
import { rankImages } from './rank.mjs';

const GAME_SUFFIX = '_(Hollow_Knight)'; // le wiki couvre aussi Silksong

export class WikiService {
  #cache; #fetchPage; #pending = new Map();

  constructor({ cache, fetchPage }) { this.#cache = cache; this.#fetchPage = fetchPage; }

  async imagesFor(description) { return rankImages(description, await this.#images(pageFor(description.link))); }

  #images(page) {
    const cached = this.#cache.get(page);
    if (cached) return cached;
    if (!this.#pending.has(page)) this.#pending.set(page, this.#download(page).finally(() => this.#pending.delete(page)));
    return this.#pending.get(page);
  }

  async #download(page) {
    let { html } = await this.#fetchPage(page);
    if (isDisambiguation(html) && !page.endsWith(GAME_SUFFIX)) ({ html } = await this.#fetchPage(page + GAME_SUFFIX));
    const images = extractImages(html);
    this.#cache.set(page, images);
    return images;
  }
}
