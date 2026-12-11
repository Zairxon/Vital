import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { isNewer, checkForUpdate } from '../update.js';

const fakeFetch = (body, ok = true) => async () => ({ ok, json: async () => body });

describe('isNewer', () => {
  it('сравнивает по числам, а не по строкам', () => {
    expect(isNewer('1.10.0', '1.9.0')).toBe(true);
    expect(isNewer('v1.5.0', '1.5.0')).toBe(false);
    expect(isNewer('1.4.9', '1.5.0')).toBe(false);
  });
});

describe('checkForUpdate', () => {
  it('отдаёт версию и ссылку на APK, если вышла новее', async () => {
    const f = fakeFetch({ version: '1.7.0', url: 'apk' });
    expect(await checkForUpdate('1.6.0', f)).toEqual({ version: '1.7.0', url: 'apk' });
  });
  it('null, если версия та же', async () => {
    expect(await checkForUpdate('1.7.0', fakeFetch({ version: '1.7.0', url: 'apk' }))).toBeNull();
  });
  it('отказ сервера и отсутствие сети не выдаются за «последняя версия»', async () => {
    expect(await checkForUpdate('1.0.0', fakeFetch({}, false))).toEqual({ failed: true });
    expect(await checkForUpdate('1.0.0', async () => { throw new Error('offline'); })).toEqual({ failed: true });
  });
});

describe('version.json', () => {
  it('совпадает с версией в package.json', () => {
    const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
    const published = read('../../../version.json');
    expect(published.version).toBe(read('../../../package.json').version);
    expect(published.url).toContain(`v${published.version}/vital-${published.version}.apk`);
  });
});
