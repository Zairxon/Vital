import { describe, it, expect } from 'vitest';
import { previewType, sniffType, fileExt } from '../preview.js';

describe('что показываем внутри приложения', () => {
  it('PDF и .docx — да, остальное — нет', () => {
    expect(previewType({ name: 'Паспорт.PDF', fileId: 'f1.pdf' })).toBe('pdf');
    expect(previewType({ fileId: 'f2.docx' })).toBe('docx');
    expect(previewType({ name: 'старый.doc', fileId: 'f3.doc' })).toBe(null);
    expect(previewType({ name: 'DS1.pfx', fileId: 'f4.pfx' })).toBe(null);
    expect(previewType(undefined)).toBe(null);
  });

  it('узнаёт .docx и PDF по содержимому', () => {
    expect(sniffType(new TextEncoder().encode('%PDF-1.7'))).toBe('pdf');
    expect(sniffType(new Uint8Array([0x50, 0x4b, 3, 4]))).toBe('docx');
    expect(sniffType(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]))).toBe('msdoc');
    expect(sniffType(new TextEncoder().encode('text'))).toBe(null);
    expect(fileExt({ name: 'Объективка.doc' })).toBe('DOC');
  });
});
