// Défenses d'un serveur local : il ne doit répondre qu'à la page qu'il a lui-même servie.
import { IMAGE_HOST } from '../wiki/parser.mjs';

const CSP = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "font-src 'self'", "connect-src 'self'",
  `img-src 'self' https://${IMAGE_HOST}`, "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
].join('; ');

export const SECURITY_HEADERS = {
  'Content-Security-Policy': CSP,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

const LOCAL_NAMES = ['localhost', '127.0.0.1', '[::1]'];

/** Renvoie un code d'erreur HTTP, ou null si la requête est acceptée. */
export function rejectionCode(req, port) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return 405;
  // Un nom de domaine piégé (DNS rebinding) arrive avec son propre en-tête Host.
  if (!LOCAL_NAMES.some(name => req.headers.host === `${name}:${port}`)) return 403;
  // Un autre site ouvert dans le navigateur ne doit pas lire l'API (la navigation directe reste permise).
  const site = req.headers['sec-fetch-site'];
  if ((site === 'cross-site' || site === 'same-site') && req.headers['sec-fetch-mode'] !== 'navigate') return 403;
  return null;
}
