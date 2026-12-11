import { describe, it, expect } from 'vitest';
import { extOf, isKeyFile } from '../openers.js';

describe('openers', () => {
  it('расширение берётся без учёта регистра', () => {
    expect(extOf('Паспорт.PDF')).toBe('pdf');
    expect(extOf('без расширения')).toBe('');
  });
  it('узнаёт файлы электронного ключа', () => {
    expect(isKeyFile('DS123.pfx')).toBe(true);
    expect(isKeyFile('anketa.docx')).toBe(false);
  });
});
