import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '@/common/database/prisma.service';
import { cached } from '@/common/cache/cache';
import { CreateConnectorTokenDto, HeartbeatDto, RegisterConnectorDto } from './dto';

/** A registration token is valid for this long, and only once. */
export const TOKEN_TTL_MINUTES = 30;
/** Heartbeats run about every minute; no heartbeat for this long means the connector is not online. */
export const HEARTBEAT_INTERVAL_SECONDS = 60;
export const HEARTBEAT_STALE_MINUTES = 5;

/** Secrets are random, so a fast hash is enough; they are never stored or logged in plain text. */
export const hashSecret = (value: string) => createHash('sha256').update(value).digest('hex');
const newSecret = () => randomBytes(32).toString('base64url');

const PUBLIC_FIELDS = {
  id: true,
  company_id: true,
  location_id: true,
  name: true,
  machine_name: true,
  version: true,
  status: true,
  last_heartbeat_at: true,
  last_ip: true,
  registered_at: true,
  revoked_at: true,
  location: { select: { id: true, name: true } },
} as const;

@Injectable()
export class ConnectorService {
  constructor(private prisma: PrismaService) {}

  /** Creates a registration token. The plain token is returned once and never stored. */
  async createToken(dto: CreateConnectorTokenDto, createdBy: string | null) {
    if (dto.location_id) {
      // Reading the location applies the caller's scope, so another company's branch is "not found".
      const location = await this.prisma.location.findFirst({
        where: { id: dto.location_id, company_id: dto.company_id },
        select: { id: true },
      });
      if (!location) throw new BadRequestException('Branch not found in this company');
    }
    const token = newSecret();
    const expiresAt = new Date(Date.now() + TOKEN_TTL_MINUTES * 60 * 1000);
    await this.prisma.connectorEnrollmentToken.create({
      data: {
        company_id: dto.company_id,
        location_id: dto.location_id || null,
        token_hash: hashSecret(token),
        expires_at: expiresAt,
        created_by: createdBy,
      },
    });
    return { token, expires_at: expiresAt, company_id: dto.company_id, location_id: dto.location_id ?? null };
  }

  async findAll(companyId?: string) {
    // The rows are cached; "online" depends on the clock, so it is worked out on every request.
    const rows = await cached('connectors', { companyId }, ['connectors', 'connector-status', 'org'], () =>
      this.prisma.localConnector.findMany({
        where: companyId ? { company_id: companyId } : undefined,
        select: PUBLIC_FIELDS,
        orderBy: [{ company_id: 'asc' }, { name: 'asc' }],
      }),
    );
    const staleBefore = Date.now() - HEARTBEAT_STALE_MINUTES * 60 * 1000;
    return rows.map((c) => ({
      ...c,
      online: c.status === 'ACTIVE' && !!c.last_heartbeat_at && new Date(c.last_heartbeat_at).getTime() >= staleBefore,
    }));
  }

  /** Revoking takes effect on the connector's next call, which is then refused. */
  async revoke(id: string) {
    const connector = await this.prisma.localConnector.findUnique({ where: { id }, select: { id: true, status: true } });
    if (!connector) throw new NotFoundException('Connector not found');
    if (connector.status === 'REVOKED') return { id, status: 'REVOKED' };
    await this.prisma.localConnector.update({
      where: { id },
      data: { status: 'REVOKED', revoked_at: new Date() },
    });
    return { id, status: 'REVOKED' };
  }

  /**
   * Called by the connector. The token is claimed with a conditional update, so two
   * simultaneous calls cannot both register with the same token.
   */
  async register(dto: RegisterConnectorDto, ip: string | null) {
    const now = new Date();
    const token = await this.prisma.connectorEnrollmentToken.findUnique({
      where: { token_hash: hashSecret(dto.token) },
    });
    if (!token || token.used_at || token.expires_at.getTime() < now.getTime()) {
      // One message for every case, so a caller cannot learn which tokens exist.
      throw new UnauthorizedException('Registration token is invalid, already used, or expired');
    }

    const credential = newSecret();
    const connector = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.connectorEnrollmentToken.updateMany({
        where: { id: token.id, used_at: null },
        data: { used_at: now },
      });
      if (claimed.count !== 1) throw new UnauthorizedException('Registration token is invalid, already used, or expired');
      return tx.localConnector.create({
        data: {
          company_id: token.company_id,
          location_id: token.location_id,
          name: dto.name.trim(),
          machine_name: dto.machine_name?.trim() || null,
          version: dto.version?.trim() || null,
          credential_hash: hashSecret(credential),
          last_heartbeat_at: now,
          last_ip: ip,
        },
      });
    });

    return {
      connector_id: connector.id,
      credential,
      company_id: connector.company_id,
      location_id: connector.location_id,
      heartbeat_interval_seconds: HEARTBEAT_INTERVAL_SECONDS,
    };
  }

  /** Called by the connector with its credential. A revoked or unknown credential is refused. */
  async heartbeat(credential: string, dto: HeartbeatDto, ip: string | null) {
    const connector = await this.prisma.localConnector.findUnique({
      where: { credential_hash: hashSecret(credential) },
      select: { id: true, status: true },
    });
    if (!connector || connector.status !== 'ACTIVE') {
      throw new UnauthorizedException('Connector is not authorised');
    }
    await this.prisma.localConnector.update({
      where: { id: connector.id },
      data: {
        last_heartbeat_at: new Date(),
        last_ip: ip,
        ...(dto.version !== undefined && { version: dto.version.trim() || null }),
        ...(dto.machine_name !== undefined && { machine_name: dto.machine_name.trim() || null }),
      },
    });
    return { ok: true, heartbeat_interval_seconds: HEARTBEAT_INTERVAL_SECONDS };
  }
}
