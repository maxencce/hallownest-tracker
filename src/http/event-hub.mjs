// Événements envoyés aux onglets ouverts (Server-Sent Events).
import crypto from 'node:crypto';

const PING_MS = 25_000;
const MAX_CLIENTS = 32;

export class EventHub {
  #clients = new Set();
  #bootId = crypto.randomUUID(); // change à chaque démarrage : l'onglet sait qu'il doit se recharger
  #ping = setInterval(() => this.#write(': ping\n\n'), PING_MS);

  get size() { return this.#clients.size; }

  subscribe(req, res) {
    if (this.#clients.size >= MAX_CLIENTS) { res.writeHead(503).end(); return; }
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    res.write(`retry: 2000\nevent: hello\ndata: ${this.#bootId}\n\n`);
    this.#clients.add(res);
    req.on('close', () => this.#clients.delete(res));
  }

  broadcast(event) { this.#write(`event: ${event}\ndata: ${Date.now()}\n\n`); }

  close() {
    clearInterval(this.#ping);
    for (const res of this.#clients) res.end();
    this.#clients.clear();
  }

  #write(text) { for (const res of this.#clients) if (!res.write(text) && res.destroyed) this.#clients.delete(res); }
}
