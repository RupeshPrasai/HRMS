import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { CreateCategoryDto, CreateFieldDto, CreateSubcategoryDto } from './dto/add-employee-form.dto';

@Injectable()
export class AddEmployeeFormService {
  constructor(private prisma: PrismaService) {}

  /** Every category, subcategory and field in display order. `on_form` marks what the Add Employee form shows. */
  async catalog() {
    const rows = await this.prisma.addEmployeeFormCategory.findMany({
      orderBy: { sort_order: 'asc' },
      include: {
        subcategories: {
          orderBy: { sort_order: 'asc' },
          include: { fields: { orderBy: { sort_order: 'asc' } } },
        },
      },
    });
    return rows.map((c) => ({
      ...c,
      subcategories: c.subcategories.map((s) => ({
        ...s,
        fields: s.fields.map((f) => ({ ...f, options: f.options ? (JSON.parse(f.options) as string[]) : [] })),
      })),
    }));
  }

  /** Sets which fields the form shows. Locked fields are always shown. */
  async saveSelection(keys: string[]) {
    const known = await this.prisma.addEmployeeFormField.findMany({ select: { key: true } });
    const names = new Set(known.map((f) => f.key));
    const unknown = keys.filter((k) => !names.has(k));
    if (unknown.length) throw new BadRequestException(`Unknown fields: ${unknown.join(', ')}`);

    await this.prisma.$transaction([
      this.prisma.addEmployeeFormField.updateMany({ data: { on_form: false } }),
      this.prisma.addEmployeeFormField.updateMany({ where: { key: { in: keys } }, data: { on_form: true } }),
      this.prisma.addEmployeeFormField.updateMany({ where: { locked: true }, data: { on_form: true } }),
    ]);
    return this.catalog();
  }

  async createCategory(dto: CreateCategoryDto) {
    const sort_order = await this.prisma.addEmployeeFormCategory.count();
    return this.write(
      () => this.prisma.addEmployeeFormCategory.create({ data: { name: dto.name.trim(), sort_order } }),
      'Category',
    );
  }

  async createSubcategory(dto: CreateSubcategoryDto) {
    const sort_order = await this.prisma.addEmployeeFormSubcategory.count({ where: { category_id: dto.category_id } });
    return this.write(
      () => this.prisma.addEmployeeFormSubcategory.create({ data: { category_id: dto.category_id, name: dto.name.trim(), sort_order } }),
      'Subcategory',
    );
  }

  async createField(dto: CreateFieldDto) {
    const sort_order = await this.prisma.addEmployeeFormField.count({ where: { subcategory_id: dto.subcategory_id } });
    return this.write(
      () =>
        this.prisma.addEmployeeFormField.create({
          data: {
            subcategory_id: dto.subcategory_id,
            key: dto.key,
            label: dto.label.trim(),
            field_type: dto.field_type || 'text',
            options: dto.options?.length ? JSON.stringify(dto.options) : null,
            required: !!dto.required,
            locked: !!dto.locked,
            builtin: false,
            on_form: !!dto.locked,
            sort_order,
          },
        }),
      'Field',
    );
  }

  removeCategory(id: string) {
    return this.write(() => this.prisma.addEmployeeFormCategory.delete({ where: { id } }), 'Category');
  }

  removeSubcategory(id: string) {
    return this.write(() => this.prisma.addEmployeeFormSubcategory.delete({ where: { id } }), 'Subcategory');
  }

  async removeField(id: string) {
    const field = await this.prisma.addEmployeeFormField.findUnique({ where: { id } });
    if (!field) throw new NotFoundException('Field not found');
    // Built-in fields are tied to the employee record; hide them with the selection instead.
    if (field.builtin) throw new BadRequestException('Built-in fields cannot be deleted');
    return this.write(() => this.prisma.addEmployeeFormField.delete({ where: { id } }), 'Field');
  }

  private async write<T>(op: () => Promise<T>, what: string): Promise<T> {
    try {
      return await op();
    } catch (e: any) {
      if (e?.code === 'P2002') throw new ConflictException(`${what} already exists`);
      if (e?.code === 'P2003' || e?.code === 'P2025') throw new NotFoundException(`${what} not found`);
      throw e;
    }
  }
}
