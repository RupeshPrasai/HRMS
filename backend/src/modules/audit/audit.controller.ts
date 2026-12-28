import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '@/common/database/prisma.service';

const PAGE_SIZE = 50;

// No @Access(): the log spans every company, so it is for administrators only.
@ApiTags('Audit')
@ApiBearerAuth()
@Controller('audit-logs')
export class AuditController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async findAll(
    @Query('entityType') entityType?: string,
    @Query('entityId') entityId?: string,
    @Query('action') action?: string,
    @Query('userId') userId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('page') page?: string,
  ) {
    const date = (value?: string, suffix = '') => {
      const parsed = value ? new Date(value + suffix) : null;
      return parsed && !isNaN(parsed.getTime()) ? parsed : undefined;
    };
    const where = {
      ...(entityType ? { entity_type: entityType } : {}),
      ...(entityId ? { entity_id: entityId } : {}),
      ...(action ? { action } : {}),
      ...(userId ? { performed_by: userId } : {}),
      created_at: { gte: date(from, 'T00:00:00'), lte: date(to, 'T23:59:59.999') },
    };
    const current = Math.max(1, Number(page) || 1);
    const [total, rows, types, users] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: (current - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
      this.prisma.auditLog.findMany({ distinct: ['entity_type'], select: { entity_type: true } }),
      this.prisma.user.findMany({ select: { id: true, username: true } }),
    ]);
    const names = new Map(users.map((u) => [u.id, u.username]));
    return {
      total,
      page: current,
      pageSize: PAGE_SIZE,
      entityTypes: types.map((t) => t.entity_type).sort(),
      users,
      items: rows.map((r) => ({ ...r, performed_by_name: names.get(r.performed_by) ?? r.performed_by })),
    };
  }
}
