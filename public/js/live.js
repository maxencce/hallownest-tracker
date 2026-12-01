// Connexion en direct : recharge l'état à chaque sauvegarde.
import { $ } from './dom.js';

const REFRESH_TEXT_MS = 15_000;

export function connectLive(ctx, { onUpdate, onGame }) {
  let online = false, bootId = null;

  const showText = () => {
    if (!online) return;
    const savedAt = ctx.state?.savedAt;
    $('#liveText').textContent = ctx.i18n.t('live.on', { ago: savedAt ? ctx.i18n.ago(savedAt) : '—' });
  };
  const setOnline = value => {
    online = value;
    $('#dot').className = `dot ${value ? 'on' : 'off'}`;
    if (value) showText(); else $('#liveText').textContent = ctx.i18n.t('live.off');
  };

  const events = new EventSource('/api/events');
  events.onopen = () => setOnline(true);
  events.onerror = () => setOnline(false);
  events.addEventListener('hello', e => {
    if (bootId && bootId !== e.data) location.reload(); // le tracker a été relancé, peut-être dans une autre version
    bootId = e.data;
  });
  events.addEventListener('update', async () => { await onUpdate(); showText(); });
  events.addEventListener('game', onGame);
  events.addEventListener('reload', () => location.reload());
  setInterval(showText, REFRESH_TEXT_MS);
  return { showText };
}
