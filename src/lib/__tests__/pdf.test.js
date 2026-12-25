import { describe, it, expect } from 'vitest';
import { buildPdf } from '../pdf.js';

describe('PDF из фото', () => {
  it('по странице на фото, смещения в xref верные', () => {
    const img = { jpeg: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), width: 100, height: 200 };
    const text = new TextDecoder('latin1').decode(buildPdf([img, img]));
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text).toContain('/Count 2');
    const xref = Number(/startxref\n(\d+)/.exec(text)[1]);
    expect(text.slice(xref, xref + 4)).toBe('xref');
    const rows = text.slice(xref).split('\n').slice(3, 11);
    rows.forEach((row, i) => expect(text.slice(Number(row.slice(0, 10))).startsWith(`${i + 1} 0 obj`)).toBe(true));
  });
});
