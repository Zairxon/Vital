/** Версия приложения — подставляется при сборке из package.json (vite.config.js). */
// eslint-disable-next-line no-undef
export const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.0.0';
/**
 * Откуда узнаём о новой версии. Файл version.json в репозитории: у GitHub API
 * лимит 60 запросов в час на весь IP, и телефон получал отказ.
 */
export const VERSION_URL = 'https://raw.githubusercontent.com/Zairxon/Vital/main/version.json';
