import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { LoginPageDto } from './login-page.dto';

const ID = 'default';
const DEFAULTS: LoginPageDto = { design: 'corporate-blue', brand: '', background: '' };
const BRAND = { name: true, logo_url: true, email: true };

@Injectable()
export class LoginPageService {
  constructor(private prisma: PrismaService) {}

  private async config(): Promise<LoginPageDto> {
    const row = await this.prisma.loginPageSetting.findUnique({ where: { id: ID } });
    try {
      return row ? { ...DEFAULTS, ...JSON.parse(row.config) } : DEFAULTS;
    } catch {
      return DEFAULTS;
    }
  }

  private async brand(key: string) {
    const [kind, id] = key.split(':');
    if (kind === 'company') {
      const company = await this.prisma.company.findUnique({
        where: { id },
        select: { ...BRAND, organization: { select: { logo_url: true } } },
      });
      if (company) return { ...company, logo_url: company.logo_url || company.organization.logo_url };
    }
    if (kind === 'org') {
      const org = await this.prisma.organization.findUnique({ where: { id }, select: BRAND });
      if (org) return org;
    }
    return this.prisma.organization.findFirst({ orderBy: { created_at: 'asc' }, select: BRAND });
  }

  /** Public: only what the sign-in page shows. */
  async show() {
    const config = await this.config();
    const brand = await this.brand(config.brand);
    return {
      ...config,
      name: brand?.name ?? '',
      logo: brand?.logo_url ?? '',
      supportEmail: brand?.email ?? '',
    };
  }

  async save(dto: LoginPageDto) {
    const config = JSON.stringify(dto);
    await this.prisma.loginPageSetting.upsert({ where: { id: ID }, create: { id: ID, config }, update: { config } });
    return this.show();
  }
}
