import { randomBytes } from 'crypto';
import { openSecret, sealSecret } from './secret-box';

describe('secret-box', () => {
  const originalKey = process.env.ATTENDANCE_SECRET_KEY;

  beforeEach(() => {
    process.env.ATTENDANCE_SECRET_KEY = randomBytes(32).toString('base64');
  });

  afterAll(() => {
    if (originalKey === undefined) delete process.env.ATTENDANCE_SECRET_KEY;
    else process.env.ATTENDANCE_SECRET_KEY = originalKey;
  });

  it('round-trips a comm key', () => {
    const sealed = sealSecret('12345678');
    expect(openSecret(sealed)).toBe('12345678');
  });

  it('never stores the plain value', () => {
    const sealed = sealSecret('12345678');
    expect(sealed).not.toContain('12345678');
    expect(sealed.startsWith('v1:')).toBe(true);
  });

  it('uses a fresh IV each time', () => {
    expect(sealSecret('0')).not.toBe(sealSecret('0'));
  });

  it('refuses a tampered value', () => {
    const parts = sealSecret('0').split(':');
    const flipped = Buffer.from(parts[3], 'base64');
    flipped[0] ^= 0xff;
    parts[3] = flipped.toString('base64');
    expect(() => openSecret(parts.join(':'))).toThrow();
  });

  it('fails when the key is missing or the wrong size', () => {
    delete process.env.ATTENDANCE_SECRET_KEY;
    expect(() => sealSecret('0')).toThrow('ATTENDANCE_SECRET_KEY is not set');
    process.env.ATTENDANCE_SECRET_KEY = randomBytes(16).toString('base64');
    expect(() => sealSecret('0')).toThrow('must be 32 bytes');
  });

  it('refuses a value it did not seal', () => {
    expect(() => openSecret('plain')).toThrow('Unrecognised sealed value');
  });
});
