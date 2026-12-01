// Préférences gardées dans le navigateur. Facultatif : tout marche sans.
const PREFIX = 'hk.';

export const store = {
  get(key, fallback) {
    try {
      const value = localStorage.getItem(PREFIX + key);
      return value === null ? fallback : JSON.parse(value);
    } catch { return fallback; }
  },
  set(key, value) { try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch { /* stockage bloqué */ } },
};
