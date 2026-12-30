import { UnauthorizedException } from '@nestjs/common';
import { ConnectorService, hashSecret } from './connector.service';

type Row = Record<string, any>;

/** In-memory stand-in for the three tables the service uses. */
function fakePrisma() {
  const tokens: Row[] = [];
  const connectors: Row[] = [];
  let n = 0;
  const id = () => `id${++n}`;
  const prisma: any = {
    location: { findFirst: jest.fn(async () => ({ id: 'loc1' })) },
    connectorEnrollmentToken: {
      create: jest.fn(async ({ data }) => {
        const row = { id: id(), used_at: null, ...data };
        tokens.push(row);
        return row;
      }),
      findUnique: jest.fn(async ({ where }) => tokens.find((t) => t.token_hash === where.token_hash) ?? null),
      updateMany: jest.fn(async ({ where, data }) => {
        const hit = tokens.filter((t) => t.id === where.id && t.used_at === where.used_at);
        hit.forEach((t) => Object.assign(t, data));
        return { count: hit.length };
      }),
    },
    localConnector: {
      create: jest.fn(async ({ data }) => {
        const row = { id: id(), status: 'ACTIVE', ...data };
        connectors.push(row);
        return row;
      }),
      findUnique: jest.fn(async ({ where }) => {
        const key = where.credential_hash ? 'credential_hash' : 'id';
        return connectors.find((c) => c[key] === where[key]) ?? null;
      }),
      update: jest.fn(async ({ where, data }) => {
        const row = connectors.find((c) => c.id === where.id);
        Object.assign(row!, data);
        return row;
      }),
    },
    $transaction: async (fn: any) => fn(prisma),
  };
  return { prisma, tokens, connectors };
}

const dto = (token: string) => ({ token, name: 'HO gate PC', machine_name: 'DESK-1', version: '0.1.0' });

describe('ConnectorService', () => {
  it('returns the token once and stores only its hash', async () => {
    const { prisma, tokens } = fakePrisma();
    const svc = new ConnectorService(prisma);
    const { token } = await svc.createToken({ company_id: 'co1', location_id: 'loc1' }, 'user1');
    expect(tokens[0].token_hash).toBe(hashSecret(token));
    expect(JSON.stringify(tokens[0])).not.toContain(token);
  });

  it('registers once: the same token cannot be used twice', async () => {
    const { prisma } = fakePrisma();
    const svc = new ConnectorService(prisma);
    const { token } = await svc.createToken({ company_id: 'co1', location_id: 'loc1' }, 'user1');
    const first = await svc.register(dto(token), '10.0.0.7');
    expect(first.credential).toBeTruthy();
    await expect(svc.register(dto(token), '10.0.0.7')).rejects.toThrow(UnauthorizedException);
  });

  it('refuses an expired token', async () => {
    const { prisma, tokens } = fakePrisma();
    const svc = new ConnectorService(prisma);
    const { token } = await svc.createToken({ company_id: 'co1' }, null);
    tokens[0].expires_at = new Date(Date.now() - 1000);
    await expect(svc.register(dto(token), null)).rejects.toThrow('invalid, already used, or expired');
  });

  it('refuses an unknown token with the same message', async () => {
    const { prisma } = fakePrisma();
    const svc = new ConnectorService(prisma);
    await expect(svc.register(dto('x'.repeat(40)), null)).rejects.toThrow('invalid, already used, or expired');
  });

  it('stores the connector credential as a hash, never the credential itself', async () => {
    const { prisma, connectors } = fakePrisma();
    const svc = new ConnectorService(prisma);
    const { token } = await svc.createToken({ company_id: 'co1', location_id: 'loc1' }, 'user1');
    const { credential } = await svc.register(dto(token), null);
    expect(connectors[0].credential_hash).toBe(hashSecret(credential));
    expect(JSON.stringify(connectors[0])).not.toContain(credential);
  });

  it('accepts a heartbeat from the active credential', async () => {
    const { prisma, connectors } = fakePrisma();
    const svc = new ConnectorService(prisma);
    const { token } = await svc.createToken({ company_id: 'co1', location_id: 'loc1' }, 'user1');
    const { credential } = await svc.register(dto(token), null);
    await expect(svc.heartbeat(credential, { version: '0.1.1' }, '10.0.0.8')).resolves.toMatchObject({ ok: true });
    expect(connectors[0].version).toBe('0.1.1');
  });

  it('refuses a heartbeat after revocation', async () => {
    const { prisma } = fakePrisma();
    const svc = new ConnectorService(prisma);
    const { token } = await svc.createToken({ company_id: 'co1', location_id: 'loc1' }, 'user1');
    const { credential, connector_id } = await svc.register(dto(token), null);
    await svc.revoke(connector_id);
    await expect(svc.heartbeat(credential, {}, null)).rejects.toThrow(UnauthorizedException);
  });

  it('refuses an unknown credential', async () => {
    const { prisma } = fakePrisma();
    const svc = new ConnectorService(prisma);
    await expect(svc.heartbeat('not-a-real-credential', {}, null)).rejects.toThrow(UnauthorizedException);
  });
});
