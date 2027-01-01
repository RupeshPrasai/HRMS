import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';

const ROUNDS = 12;

export const hashPassword = (password: string) => bcrypt.hash(password, ROUNDS);
export const verifyPassword = (password: string, hash: string) => bcrypt.compare(password, hash);
export const temporaryPassword = () => randomBytes(12).toString('base64url');
export const isHashed = (value: string) => /^\$2[aby]\$\d{2}\$/.test(value);
