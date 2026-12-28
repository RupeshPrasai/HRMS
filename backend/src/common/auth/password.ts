import * as bcrypt from 'bcryptjs';

const ROUNDS = 12;

export const hashPassword = (password: string) => bcrypt.hash(password, ROUNDS);
export const verifyPassword = (password: string, hash: string) => bcrypt.compare(password, hash);
export const isHashed = (value: string) => /^\$2[aby]\$\d{2}\$/.test(value);
