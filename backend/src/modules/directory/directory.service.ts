import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { requestContext, runUnscoped } from '@/common/request-context';
import { DIRECTORY_MENU } from '@/common/auth/menu-access';
import { ADMIN_ROLE } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/auth-user';
import { Audience, DEFAULT_CONFIG, DirectoryConfig } from './directory.config';
import { DirectoryConfigDto } from './directory.dto';

const ID = 'default';
const LEFT = ['INACTIVE', 'RESIGNED', 'TERMINATED'];

// The superuser is in every audience; turning a feature off hides it from everyone.
const allowed = (user: AuthUser, enabled: boolean, audience: Audience) =>
  enabled && (audience === 'Everyone' || user.roles.includes(ADMIN_ROLE) || user.roles.includes(audience));

const parse = (text: string | null | undefined): Record<string, string> => {
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return {};
  }
};

// Only web addresses become links; a bare profile name is put on the site's own address.
const profileLink = (value: string | undefined, site: string) => {
  const v = String(value || '').trim();
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return v;
  return v.includes(site) ? `https://${v.replace(/^\/+/, '')}` : `https://${site}/${encodeURIComponent(v.replace(/^@/, ''))}`;
};

@Injectable()
export class DirectoryService {
  constructor(private prisma: PrismaService) {}

  async config(): Promise<DirectoryConfig> {
    const row = await this.prisma.directorySetting.findUnique({ where: { id: ID } });
    if (!row) return DEFAULT_CONFIG;
    const saved = parse(row.config) as unknown as Partial<DirectoryConfig>;
    return { ...DEFAULT_CONFIG, ...saved, fields: { ...DEFAULT_CONFIG.fields, ...saved.fields } };
  }

  async settings(user: AuthUser) {
    const config = await this.config();
    // An access level that controls the menus can hide both as well.
    const shown = !user.menus || DIRECTORY_MENU in user.menus;
    return {
      ...config,
      canViewDirectory: shown && allowed(user, config.directoryEnabled, config.directoryAudience),
      canViewOrgChart: shown && allowed(user, config.orgChartEnabled, config.orgChartAudience),
    };
  }

  async save(dto: DirectoryConfigDto) {
    const config = JSON.stringify(dto);
    await this.prisma.directorySetting.upsert({ where: { id: ID }, create: { id: ID, config }, update: { config } });
    return this.config();
  }

  /** Current staff of the user's own company (all companies for the superuser), whatever records they may open. */
  private async staff() {
    const scope = requestContext.getStore()?.scope;
    const rows = await runUnscoped(() =>
      this.prisma.employee.findMany({
        where: {
          ...(scope ? { company_id: scope.companyId } : {}),
          employment_status: { notIn: LEFT },
          joined_date: { lte: new Date() },
        },
        include: {
          department: { include: { division: true } },
          reporting_manager: { select: { first_name: true, last_name: true } },
        },
      }),
    );
    return rows;
  }

  /** Directory entries holding only the fields the configuration turns on. */
  async people(user: AuthUser) {
    const { directoryEnabled, directoryAudience, fields: show } = await this.config();
    if (!allowed(user, directoryEnabled, directoryAudience)) {
      throw new ForbiddenException('The company directory is not available to you');
    }
    const rows = await this.staff();
    const places = show.location
      ? await runUnscoped(() =>
          this.prisma.location.findMany({ where: { company_id: { in: [...new Set(rows.map((r) => r.company_id))] } } }),
        )
      : [];

    return rows.map((e) => {
      const extra = parse(e.details);
      const place = places.find((l) => l.name === e.work_location && l.company_id === e.company_id);
      return {
        id: e.id,
        companyId: e.company_id,
        firstName: e.first_name,
        lastName: e.last_name,
        name: [e.first_name, e.middle_name, e.last_name].filter(Boolean).join(' '),
        title: e.job_title,
        photo: e.profile_photo_url,
        department: show.department ? e.department?.name || '' : '',
        division: show.division ? e.department?.division?.name || '' : '',
        place: show.location ? [place?.city, place?.country].filter(Boolean).join(', ') || e.work_location || '' : '',
        timeZone: show.location ? place?.time_zone || null : null,
        email: show.email ? e.office_email || e.email : '',
        workPhone: show.workPhone ? e.office_phone || '' : '',
        extension: show.workExt ? extra.work_extension || '' : '',
        mobile: show.mobile ? e.mobile || '' : '',
        linkedin: show.linkedin ? profileLink(extra.linkedin_url, 'linkedin.com') : '',
        twitter: show.twitter ? profileLink(extra.twitter_feed, 'twitter.com') : '',
        facebook: show.facebook ? profileLink(extra.social_links_facebook_url, 'facebook.com') : '',
        manager: show.manager && e.reporting_manager ? `${e.reporting_manager.first_name} ${e.reporting_manager.last_name}` : '',
        directReports: show.directReports ? rows.filter((r) => r.reporting_to_id === e.id).length : 0,
        status: '',
      };
    });
  }

  async orgChart(user: AuthUser) {
    const { orgChartEnabled, orgChartAudience, fields } = await this.config();
    if (!allowed(user, orgChartEnabled, orgChartAudience)) {
      throw new ForbiddenException('The company org chart is not available to you');
    }
    return (await this.staff()).map((e) => ({
      id: e.id,
      companyId: e.company_id,
      name: [e.first_name, e.middle_name, e.last_name].filter(Boolean).join(' '),
      title: e.job_title,
      department: fields.department ? e.department?.name || '' : '',
      managerId: e.reporting_to_id,
    }));
  }
}
