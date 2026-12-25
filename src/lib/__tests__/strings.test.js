import { describe, it, expect, afterAll } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { STRINGS, setCurrentLang, tr } from '../strings.js';
import { expiryLabel } from '../expiry.js';
import { documentWord } from '../format.js';
import { typeLabel, emptyDb } from '../model.js';

const root = new URL('../../', import.meta.url);
const sources = ['', 'lib/', 'pages/', 'components/', 'state/'].flatMap((dir) =>
  readdirSync(new URL(dir || './', root))
    .filter((f) => /\.jsx?$/.test(f) && f !== 'strings.js')
    .map((f) => [dir + f, readFileSync(new URL(dir + f, root), 'utf8')]));

describe('переводы', () => {
  afterAll(() => setCurrentLang('ru'));

  it('во всех четырёх языках одни и те же ключи', () => {
    const ru = Object.keys(STRINGS.ru).sort();
    for (const lang of ['en', 'uz', 'uzc']) expect(Object.keys(STRINGS[lang]).sort()).toEqual(ru);
  });

  it('каждый вызываемый ключ есть в словаре, а tr и otherWord импортированы', () => {
    for (const [name, text] of sources) {
      for (const m of text.matchAll(/\bt[r]?\('([A-Za-z_0-9]+)'/g)) expect(STRINGS.ru, `${name}: ${m[1]}`).toHaveProperty(m[1]);
      for (const fn of ['tr', 'otherWord']) {
        if (new RegExp(`(?<![.\\w])${fn}\\(`).test(text)) {
          expect(text, `${name}: нет импорта ${fn}`).toMatch(new RegExp(`import \\{[^}]*\\b${fn}\\b[^}]*\\} from`));
        }
      }
    }
  });

  it('подписи меняются вместе с языком', () => {
    setCurrentLang('en');
    expect(typeLabel(emptyDb(), 'passport')).toBe('Passport');
    expect(documentWord(2)).toBe('documents');
    expect(expiryLabel('2000-01-01')).toContain('Expired');
    setCurrentLang('uz');
    expect(tr('expiringCount', { n: 2 })).toBe('Muddat: 2');
    expect(expiryLabel(new Date(Date.now() + 3 * 86400000).toISOString())).toContain('kun');
  });
});
