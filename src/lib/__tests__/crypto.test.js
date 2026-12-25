import { describe, it, expect } from 'vitest';
import { encryptBytes, decryptBytes, isEncrypted } from '../crypto.js';

const data = new TextEncoder().encode('паспорт AB1234567');

describe('шифрование копии', () => {
  it('расшифровывается тем же паролем', async () => {
    const enc = await encryptBytes(data, 'secret12');
    expect(isEncrypted(enc)).toBe(true);
    expect(await decryptBytes(enc, 'secret12')).toEqual(data);
  });
  it('неверный пароль — ошибка', async () => {
    const enc = await encryptBytes(data, 'secret12');
    await expect(decryptBytes(enc, 'other000')).rejects.toBeTruthy();
  });
  it('обычный ZIP не считается зашифрованным', () => {
    expect(isEncrypted(new Uint8Array([80, 75, 3, 4, 0, 0, 0, 0, 0, 0]))).toBe(false);
  });
});
