import { BadRequestException, ForbiddenException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { PrismaService } from '@/common/database/prisma.service';
import { ACCESS_TTL_SECONDS, signAccessToken, verifyAccessToken } from '@/common/auth/jwt';
import { hashPassword, verifyPassword } from '@/common/auth/password';
import { ADMIN_ROLE } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/auth-user';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

const REFRESH_DAYS = 7;
const RESET_MINUTES = 30;
const MAX_FAILURES = 10;
const LOCK_MINUTES = 15;

const digest = (token: string) => createHash('sha256').update(token).digest('hex');
const newToken = () => randomBytes(48).toString('base64url');

@Injectable()
export class AuthService {
  private readonly logger = new Logger('Auth');
  /** Failed logins per account. In memory: resets on restart, per server instance. */
  private failures = new Map<string, { count: number; until: number }>();
  private dummyHash = hashPassword(randomUUID());

  constructor(private prisma: PrismaService) {}

  /** Only for the very first account; after that, administrators create users. */
  async register(dto: RegisterDto) {
    if (await this.prisma.user.count()) {
      throw new ForbiddenException('Self-registration is closed. Ask an administrator for an account.');
    }
    const user = await this.prisma.user.create({
      data: {
        username: dto.username,
        email: dto.email.toLowerCase(),
        password_hash: await hashPassword(dto.password),
        first_name: dto.first_name,
        last_name: dto.last_name,
        roles: { connect: { name: ADMIN_ROLE } },
      },
    });
    return this.startSession(user.id);
  }

  async login({ username, password }: LoginDto) {
    const key = username.trim().toLowerCase();
    const failed = this.failures.get(key);
    if (failed && failed.count >= MAX_FAILURES && failed.until > Date.now()) {
      throw new UnauthorizedException(`Too many failed attempts. Try again in ${LOCK_MINUTES} minutes.`);
    }

    const user = await this.prisma.user.findFirst({
      where: { OR: [{ username }, { email: username }] },
    });
    // Compare even for unknown users so response time does not reveal accounts.
    const ok = await verifyPassword(password, user?.password_hash ?? (await this.dummyHash));
    if (!user || !ok) {
      const count = failed && failed.until > Date.now() ? failed.count + 1 : 1;
      this.failures.set(key, { count, until: Date.now() + LOCK_MINUTES * 60_000 });
      throw new UnauthorizedException('Invalid username or password');
    }
    if (!user.is_active) throw new UnauthorizedException('This account is inactive. Contact HR.');

    this.failures.delete(key);
    await this.prisma.user.update({ where: { id: user.id }, data: { last_login: new Date() } });
    return this.startSession(user.id);
  }

  async refresh(refreshToken: string) {
    const stored = await this.findRefresh(refreshToken);
    if (stored?.revoked_at) {
      // An already-used token came back: likely stolen, so end the whole login.
      // The short grace period covers two tabs refreshing at the same moment.
      if (Date.now() - stored.revoked_at.getTime() > 30_000) await this.endSession(stored.session_id);
      throw new UnauthorizedException('Session expired. Please sign in again.');
    }
    if (!stored || stored.expires_at < new Date() || !stored.user.is_active) {
      throw new UnauthorizedException('Session expired. Please sign in again.');
    }
    // Claim the token atomically so it can only be exchanged once.
    const claimed = await this.prisma.refreshToken.updateMany({
      where: { id: stored.id, revoked_at: null },
      data: { revoked_at: new Date() },
    });
    if (!claimed.count) throw new UnauthorizedException('Session expired. Please sign in again.');
    return this.startSession(stored.user_id, stored.session_id);
  }

  async logout(sessionId: string) {
    await this.endSession(sessionId);
    return { message: 'Logged out' };
  }

  /** Used by the web app's route guard: is this browser's login still good? */
  async verifySession(accessToken?: string, refreshToken?: string) {
    const payload = accessToken ? verifyAccessToken(accessToken) : null;
    if (payload) {
      const live = await this.prisma.refreshToken.findFirst({
        where: {
          session_id: payload.sid,
          revoked_at: null,
          expires_at: { gt: new Date() },
          user: { is_active: true },
        },
      });
      if (live) return { valid: true };
    }
    // Access token expired but the login can still be refreshed.
    const stored = refreshToken ? await this.findRefresh(refreshToken) : null;
    return { valid: !!stored && !stored.revoked_at && stored.expires_at > new Date() && stored.user.is_active };
  }

  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } })
      ?? await this.prisma.user.findUnique({ where: { email: email.trim() } });
    if (user?.is_active) {
      const token = newToken();
      await this.prisma.passwordResetToken.deleteMany({ where: { user_id: user.id } });
      await this.prisma.passwordResetToken.create({
        data: { user_id: user.id, token_hash: digest(token), expires_at: new Date(Date.now() + RESET_MINUTES * 60_000) },
      });
      this.deliverResetLink(user.email, token);
    }
    // Same answer either way, so this cannot be used to find accounts.
    return { message: 'If that email belongs to an account, a reset link has been sent.' };
  }

  async resetPassword(token: string, password: string) {
    const row = await this.prisma.passwordResetToken.findUnique({
      where: { token_hash: digest(token) },
      include: { user: true },
    });
    const invalid = new BadRequestException('This reset link is invalid or has expired');
    if (!row || row.used_at || row.expires_at < new Date() || !row.user.is_active) throw invalid;
    const claimed = await this.prisma.passwordResetToken.updateMany({
      where: { id: row.id, used_at: null },
      data: { used_at: new Date() },
    });
    if (!claimed.count) throw invalid;

    await this.prisma.user.update({ where: { id: row.user_id }, data: { password_hash: await hashPassword(password), must_change_password: false } });
    await this.prisma.refreshToken.deleteMany({ where: { user_id: row.user_id } });
    this.failures.delete(row.user.username.toLowerCase());
    this.failures.delete(row.user.email.toLowerCase());
    return { message: 'Password changed. You can sign in now.' };
  }

  /** The signed-in user replaces their own password. Other devices are signed out. */
  async changePassword(user: AuthUser, currentPassword: string, newPassword: string) {
    const row = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    // 400, not 401: a typo must not end the session.
    if (!(await verifyPassword(currentPassword, row.password_hash))) {
      throw new BadRequestException('The current password is wrong');
    }
    if (newPassword === currentPassword) {
      throw new BadRequestException('The new password must be different from the current one');
    }
    await this.prisma.user.update({
      where: { id: user.id },
      data: { password_hash: await hashPassword(newPassword), must_change_password: false },
    });
    await this.prisma.refreshToken.deleteMany({ where: { user_id: user.id, session_id: { not: user.sessionId } } });
    await this.prisma.passwordResetToken.deleteMany({ where: { user_id: user.id } });
    return { message: 'Password changed' };
  }

  me(user: AuthUser) {
    const { sessionId, ...profile } = user;
    return profile;
  }

  /**
   * No mail service is configured yet. Replace this with an email sender;
   * until then the link is printed on the server console outside production.
   */
  private deliverResetLink(email: string, token: string) {
    const web = process.env.CORS_ORIGIN || 'http://localhost:3000';
    if (process.env.NODE_ENV === 'production') {
      this.logger.error('Password reset requested but no email sender is configured');
    } else {
      this.logger.log(`Password reset link for ${email}: ${web}/auth/reset-password?token=${token}`);
    }
  }

  private findRefresh(token: string) {
    return this.prisma.refreshToken.findUnique({ where: { token_hash: digest(token) }, include: { user: true } });
  }

  private endSession(sessionId: string) {
    return this.prisma.refreshToken.updateMany({
      where: { session_id: sessionId, revoked_at: null },
      data: { revoked_at: new Date() },
    });
  }

  private async startSession(userId: string, sessionId: string = randomUUID()) {
    const refreshToken = newToken();
    await this.prisma.refreshToken.deleteMany({ where: { user_id: userId, expires_at: { lt: new Date() } } });
    await this.prisma.refreshToken.create({
      data: {
        user_id: userId,
        session_id: sessionId,
        token_hash: digest(refreshToken),
        expires_at: new Date(Date.now() + REFRESH_DAYS * 86_400_000),
      },
    });
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { roles: { include: { permissions: true } } },
    });
    return {
      accessToken: signAccessToken(userId, sessionId),
      refreshToken,
      expiresIn: ACCESS_TTL_SECONDS,
      refreshExpiresIn: REFRESH_DAYS * 86_400,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        employee_id: user.employee_id,
        must_change_password: user.must_change_password,
        roles: user.roles.map((r) => r.name),
        permissions: [...new Set(user.roles.flatMap((r) => r.permissions.map((p) => `${p.resource}:${p.action}`)))],
      },
    };
  }
}
