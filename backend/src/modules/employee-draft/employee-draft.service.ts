import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';

@Injectable()
export class EmployeeDraftService {
  constructor(private prisma: PrismaService) {}

  private view(row: { id: string; data: string; updated_at: Date }) {
    const data = JSON.parse(row.data) as Record<string, any>;
    const name = `${data.first_name || ''} ${data.last_name || ''}`.trim() || 'Untitled draft';
    return { id: row.id, name, updated_at: row.updated_at, data };
  }

  private async load(id: string) {
    const row = await this.prisma.employeeDraft.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Draft not found');
    return row;
  }

  async findAll() {
    const rows = await this.prisma.employeeDraft.findMany({ orderBy: { updated_at: 'desc' } });
    return rows.map((r) => this.view(r));
  }

  async findOne(id: string) {
    return this.view(await this.load(id));
  }

  async create(data: Record<string, unknown>) {
    const row = await this.prisma.employeeDraft.create({ data: { data: JSON.stringify(data) } });
    return this.view(row);
  }

  async update(id: string, data: Record<string, unknown>) {
    await this.load(id);
    const row = await this.prisma.employeeDraft.update({ where: { id }, data: { data: JSON.stringify(data) } });
    return this.view(row);
  }

  async remove(id: string) {
    await this.load(id);
    await this.prisma.employeeDraft.delete({ where: { id } });
    return { id };
  }
}
