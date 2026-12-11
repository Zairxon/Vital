import { APP_VERSION, VERSION_URL } from './version.js';

/** «v1.5.0» / «1.5.0» → [1, 5, 0]. */
function parts(v) {
  return String(v).replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
}

/** true, если версия a новее версии b. */
export function isNewer(a, b) {
  const x = parts(a);
  const y = parts(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d !== 0) return d > 0;
  }
  return false;
}

/**
 * Читает version.json. Возвращает { version, url }, если вышла версия новее,
 * null — если стоит последняя, { failed: true } — если проверить не удалось.
 */
export async function checkForUpdate(current = APP_VERSION, fetchFn = fetch) {
  try {
    const res = await fetchFn(`${VERSION_URL}?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return { failed: true };
    const { version, url } = await res.json();
    if (!version || !url) return { failed: true };
    return isNewer(version, current) ? { version, url } : null;
  } catch {
    return { failed: true };
  }
}
