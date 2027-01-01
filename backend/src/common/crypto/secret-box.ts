import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

/**
 * Encrypts values that must be stored but never shown again (for example a device comm key).
 * AES-256-GCM with a random 12-byte IV per value. The key comes from ATTENDANCE_SECRET_KEY
 * (32 random bytes, base64). There is no default: a missing or wrong-size key is an error.
 *
 * Format: v1:<iv base64>:<auth tag base64>:<ciphertext base64>
 */

const VERSION = 'v1';

function secretKey(): Buffer {
  const raw = process.env.ATTENDANCE_SECRET_KEY;
  if (!raw) throw new Error('ATTENDANCE_SECRET_KEY is not set');
  const key = Buffer.from(raw, 'base64');
  if (key.length !== 32) throw new Error('ATTENDANCE_SECRET_KEY must be 32 bytes, base64 encoded');
  return key;
}

export function sealSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', secretKey(), iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return [VERSION, iv.toString('base64'), cipher.getAuthTag().toString('base64'), data.toString('base64')].join(':');
}

export function openSecret(sealed: string): string {
  const [version, iv, tag, data] = sealed.split(':');
  if (version !== VERSION || !iv || !tag || !data) throw new Error('Unrecognised sealed value');
  const decipher = createDecipheriv('aes-256-gcm', secretKey(), Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64')), decipher.final()]).toString('utf8');
}
