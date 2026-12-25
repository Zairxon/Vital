import { describe, it, expect } from 'vitest';
import { previewType } from '../preview.js';

describe('что показываем внутри приложения', () => {
  it('PDF и .docx — да, остальное — нет', () => {
    expect(previewType({ name: 'Паспорт.PDF', fileId: 'f1.pdf' })).toBe('pdf');
    expect(previewType({ fileId: 'f2.docx' })).toBe('docx');
    expect(previewType({ name: 'старый.doc', fileId: 'f3.doc' })).toBe(null);
    expect(previewType({ name: 'DS1.pfx', fileId: 'f4.pfx' })).toBe(null);
    expect(previewType(undefined)).toBe(null);
  });
});
