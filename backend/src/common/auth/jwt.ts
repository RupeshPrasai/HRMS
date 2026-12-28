import * as jwt from 'jsonwebtoken';

export const ACCESS_TTL_SECONDS = 15 * 60;

/** No fallback secret: a guessable default would let anyone forge a login. */
export function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not set. Add it to backend/.env.');
  return secret;
}

export function signAccessToken(userId: string, sessionId: string): string {
  return jwt.sign({ sub: userId, sid: sessionId }, jwtSecret(), {
    algorithm: 'HS256',
    expiresIn: ACCESS_TTL_SECONDS,
  });
}

export function verifyAccessToken(token: string): { sub: string; sid: string } | null {
  try {
    const payload = jwt.verify(token, jwtSecret(), { algorithms: ['HS256'] }) as any;
    return payload?.sub && payload?.sid ? payload : null;
  } catch {
    return null;
  }
}
