// Applique la sécurité puis confie la requête au premier gestionnaire qui la reconnaît.
import http from 'node:http';
import { SECURITY_HEADERS, rejectionCode } from './security.mjs';

const sendText = (res, code, text) => res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' }).end(text);

export function createHttpServer({ port, handlers }) {
  const server = http.createServer((req, res) => {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value);
    const rejected = rejectionCode(req, port);
    if (rejected) return sendText(res, rejected, 'Refusé');
    let url;
    try { url = new URL(req.url, 'http://localhost'); } catch { return sendText(res, 400, 'Adresse invalide'); }
    try {
      if (!handlers.some(handle => handle(req, res, url))) sendText(res, 404, 'Introuvable');
    } catch (error) {
      console.error('Erreur interne :', error);
      if (!res.headersSent) sendText(res, 500, 'Erreur interne');
    }
  });
  server.headersTimeout = 10_000;
  return server;
}
