import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';

@Injectable()
export class OrganizationService {
  constructor(private prisma: PrismaService) {}

  private withParsedDates<T extends { established_on?: string }>(dto: T) {
    const { established_on, ...rest } = dto;
    return established_on ? { ...rest, established_on: new Date(established_on) } : rest;
  }

  async create(createOrgDto: CreateOrganizationDto) {
    try {
      return await this.prisma.organization.create({
        data: this.withParsedDates(createOrgDto),
      });
    } catch (error) {
      if (error.code === 'P2002') {
        throw new ConflictException('Organization with this email already exists');
      }
      throw error;
    }
  }

  async findAll() {
    return await this.prisma.organization.findMany({
      include: {
        companies: true,
      },
    });
  }

  async findOne(id: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { id },
      include: {
        companies: {
          include: {
            branches: true,
            departments: true,
          },
        },
      },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    return organization;
  }

  async update(id: string, updateOrgDto: UpdateOrganizationDto) {
    const organization = await this.prisma.organization.findUnique({
      where: { id },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    return await this.prisma.organization.update({
      where: { id },
      data: this.withParsedDates(updateOrgDto),
    });
  }

  async remove(id: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { id },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    return await this.prisma.organization.delete({
      where: { id },
    });
  }
}
