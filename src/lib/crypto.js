/**
 * Шифрование резервной копии паролем: PBKDF2 → AES-256-GCM.
 * Формат файла: метка, соль (16 байт), IV (12 байт), шифротекст.
 */
const MAGIC = new TextEncoder().encode('VITALENC1');
const ITERATIONS = 250_000;
export const MIN_PASSWORD = 6;

export function isEncrypted(bytes) {
  return bytes.length > MAGIC.length && MAGIC.every((b, i) => bytes[i] === b);
}

async function deriveKey(password, salt, usage) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS },
    base, { name: 'AES-GCM', length: 256 }, false, [usage]
  );
}

export async function encryptBytes(bytes, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, 'encrypt');
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes));
  const out = new Uint8Array(MAGIC.length + 28 + data.length);
  out.set(MAGIC, 0);
  out.set(salt, MAGIC.length);
  out.set(iv, MAGIC.length + 16);
  out.set(data, MAGIC.length + 28);
  return out;
}

/** Бросает ошибку, если пароль неверный или файл повреждён. */
export async function decryptBytes(bytes, password) {
  const salt = bytes.slice(MAGIC.length, MAGIC.length + 16);
  const iv = bytes.slice(MAGIC.length + 16, MAGIC.length + 28);
  const key = await deriveKey(password, salt, 'decrypt');
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, bytes.slice(MAGIC.length + 28)));
}
