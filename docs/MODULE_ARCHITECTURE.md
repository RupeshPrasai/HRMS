# HRMS Module Architecture

## 📦 Overview

This document describes the architecture and structure of the HRMS modules system, explaining how modules are organized, how they interact, and how to create new modules.

## 🏗️ Core Architecture

### Module Structure

Each module follows a consistent structure:

```
src/modules/
├── [module-name]/
│   ├── [module-name].controller.ts
│   ├── [module-name].service.ts
│   ├── [module-name].module.ts
│   ├── dto/
│   │   ├── create-[entity].dto.ts
│   │   └── update-[entity].dto.ts
│   └── interfaces/
│       └── [entity].interface.ts
```

### Module Layers

Each module is organized in layers:

1. **Controller Layer** - HTTP request/response handling
2. **Service Layer** - Business logic
3. **DTO Layer** - Data validation and transformation
4. **Database Layer** - Prisma ORM integration

---

## 📚 Current Modules

### 1. Auth Module

**Location**: `src/modules/auth/`

**Purpose**: User authentication and authorization

**Components**:
- `AuthService` - Login, register, token validation
- `AuthController` - Auth endpoints
- DTOs: `LoginDto`, `RegisterDto`

**Key Features**:
- User registration
- JWT-based authentication
- Token validation
- Role-based access control (foundation)

**Example**:
```typescript
// In any controller
@UseGuards(JwtAuthGuard)
@Get('protected')
getProtected(@Request() req) {
  return req.user;
}
```

---

### 2. Organization Module

**Location**: `src/modules/organization/`

**Purpose**: Manage organizations and companies

**Components**:
- `OrganizationService` - Organization CRUD
- `OrganizationController` - Organization endpoints
- `CompanyModule` (sub-module)
  - `CompanyService` - Company CRUD
  - `CompanyController` - Company endpoints

**Database Entities**:
- `Organization` - Top-level organization
- `Company` - Business entities within organizations
- `Branch` - Physical locations

**Key Features**:
- Multi-organization support
- Multi-company hierarchy
- Branch management

**Usage**:
```
POST   /organizations                    - Create
GET    /organizations                    - List
GET    /organizations/:id                - Get
PATCH  /organizations/:id                - Update
DELETE /organizations/:id                - Delete

POST   /organizations/:id/companies      - Create company
GET    /organizations/:id/companies      - List companies
```

---

### 3. Department Module

**Location**: `src/modules/department/`

**Purpose**: Manage organizational departments

**Components**:
- `DepartmentService` - Department CRUD
- `DepartmentController` - Department endpoints

**Database Entities**:
- `Department` - Department hierarchy
  - Supports nested departments (parent_id)
  - Linked to companies and branches
  - Manager assignments

**Key Features**:
- Department hierarchy (sub-departments)
- Manager assignments
- Department statistics
- Headcount tracking

**Usage**:
```
POST   /departments                           - Create
GET    /departments                           - List
GET    /departments/:id                       - Get
PATCH  /departments/:id                       - Update
DELETE /departments/:id                       - Delete
GET    /departments/company/:id/hierarchy     - Hierarchy
GET    /departments/:id/stats                 - Statistics
```

---

### 4. Employee Module

**Location**: `src/modules/employee/`

**Purpose**: Manage employee information

**Components**:
- `EmployeeService` - Employee CRUD and business logic
- `EmployeeController` - Employee endpoints

**Database Entities**:
- `Employee` - Main employee record
- `EmploymentHistory` - Historical records
- `Document` - Employee documents
- `EmergencyContact` - Emergency contacts
- `FamilyMember` - Family information

**Key Features**:
- Complete employee profiles
- Employment type and status tracking
- Organizational hierarchy (reporting structure)
- Document management
- Employment history
- Multi-company support

**Usage**:
```
POST   /employees                              - Create
GET    /employees                              - List
GET    /employees/:id                          - Get
PATCH  /employees/:id                          - Update
DELETE /employees/:id                          - Delete
GET    /employees/email/:email                 - Get by email
GET    /employees/:id/direct-reports           - Direct reports
GET    /employees/department/:id/headcount     - Headcount
```

---

## 🔄 Module Interactions

### Dependency Flow

```
Auth Module
    ↓
├── Organization Module
│   ├── Company Module
│   └── Department Module
│       └── Employee Module
└── Employee Module
```

### Cross-Module Communications

**Example: Creating an Employee**

1. **Employee Controller** receives POST request
2. **Employee Service** validates data
   - Checks if Company exists (Organization Module)
   - Checks if Department exists (Department Module)
   - Generates unique Employee ID
3. **Prisma ORM** creates record in database
4. Returns populated response

**Example: Department Statistics**

1. **Department Service** queries employees
   - Uses Prisma to find all employees in department
   - Counts by employment type and status
   - Returns aggregated stats

---

## 🛠️ Creating New Modules

### Step-by-Step Guide

#### 1. Create Module Directory
```bash
mkdir -p src/modules/[module-name]
cd src/modules/[module-name]
```

#### 2. Create DTOs

**src/modules/[module-name]/dto/create-[entity].dto.ts**:
```typescript
import { IsString, IsOptional, IsEmail } from 'class-validator';

export class Create[Entity]Dto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEmail()
  email?: string;
}
```

**src/modules/[module-name]/dto/update-[entity].dto.ts**:
```typescript
import { PartialType } from '@nestjs/swagger';
import { Create[Entity]Dto } from './create-[entity].dto';

export class Update[Entity]Dto extends PartialType(Create[Entity]Dto) {}
```

#### 3. Create Service

**src/modules/[module-name]/[module-name].service.ts**:
```typescript
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { Create[Entity]Dto } from './dto/create-[entity].dto';
import { Update[Entity]Dto } from './dto/update-[entity].dto';

@Injectable()
export class [Module]Service {
  constructor(private prisma: PrismaService) {}

  async create(createDto: Create[Entity]Dto) {
    return await this.prisma.[entity].create({
      data: createDto,
    });
  }

  async findAll() {
    return await this.prisma.[entity].findMany();
  }

  async findOne(id: string) {
    const entity = await this.prisma.[entity].findUnique({
      where: { id },
    });

    if (!entity) {
      throw new NotFoundException('[Entity] not found');
    }

    return entity;
  }

  async update(id: string, updateDto: Update[Entity]Dto) {
    return await this.prisma.[entity].update({
      where: { id },
      data: updateDto,
    });
  }

  async remove(id: string) {
    return await this.prisma.[entity].delete({
      where: { id },
    });
  }
}
```

#### 4. Create Controller

**src/modules/[module-name]/[module-name].controller.ts**:
```typescript
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiResponse } from '@nestjs/swagger';
import { [Module]Service } from './[module-name].service';
import { Create[Entity]Dto } from './dto/create-[entity].dto';
import { Update[Entity]Dto } from './dto/update-[entity].dto';

@ApiTags('[Entities]')
@Controller('[entities]')
export class [Module]Controller {
  constructor(private readonly service: [Module]Service) {}

  @Post()
  @ApiResponse({ status: 201, description: '[Entity] created' })
  create(@Body() createDto: Create[Entity]Dto) {
    return this.service.create(createDto);
  }

  @Get()
  @ApiResponse({ status: 200, description: 'List all' })
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  @ApiResponse({ status: 200, description: 'Get by ID' })
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @ApiResponse({ status: 200, description: 'Updated' })
  update(
    @Param('id') id: string,
    @Body() updateDto: Update[Entity]Dto,
  ) {
    return this.service.update(id, updateDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiResponse({ status: 204, description: 'Deleted' })
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
```

#### 5. Create Module

**src/modules/[module-name]/[module-name].module.ts**:
```typescript
import { Module } from '@nestjs/common';
import { [Module]Service } from './[module-name].service';
import { [Module]Controller } from './[module-name].controller';
import { PrismaModule } from '@/common/database/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [[Module]Service],
  controllers: [[Module]Controller],
  exports: [[Module]Service],
})
export class [Module]Module {}
```

#### 6. Register in App Module

**src/app.module.ts**:
```typescript
import { [Module]Module } from '@/modules/[module-name]/[module-name].module';

@Module({
  imports: [
    // ... existing modules
    [Module]Module,
  ],
  // ...
})
export class AppModule {}
```

#### 7. Update Prisma Schema

**prisma/schema.prisma**:
```prisma
model [Entity] {
  id        String    @id @default(cuid())
  name      String
  email     String?   @unique
  
  created_at DateTime @default(now())
  updated_at DateTime @updatedAt

  @@map("[entities]")
}
```

#### 8. Create Database Migration

```bash
cd backend
npx prisma migrate dev --name add_[entity]
```

---

## 🔐 Module Patterns

### 1. Soft Deletes (Coming Soon)

```typescript
model [Entity] {
  id          String    @id
  deleted_at  DateTime?
  
  @@index([deleted_at])
}

// In service
async findAll() {
  return this.prisma.[entity].findMany({
    where: { deleted_at: null }
  });
}
```

### 2. Audit Logging

```typescript
// Add to service
private async auditLog(
  action: string,
  entityId: string,
  oldValues?: any,
  newValues?: any
) {
  await this.prisma.auditLog.create({
    data: {
      entity_type: '[Entity]',
      entity_id: entityId,
      action,
      old_values: oldValues,
      new_values: newValues,
      performed_by: this.requestContext.userId,
    },
  });
}
```

### 3. Caching with Redis

```typescript
import { CACHE_MANAGER } from '@nestjs/cache-manager';

@Injectable()
export class [Module]Service {
  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager
  ) {}

  async findOne(id: string) {
    const cached = await this.cacheManager.get(`[entity]-${id}`);
    if (cached) return cached;

    const entity = await this.prisma.[entity].findUnique({
      where: { id },
    });

    await this.cacheManager.set(`[entity]-${id}`, entity, 3600000);
    return entity;
  }
}
```

### 4. Pagination

```typescript
async findAll(page: number = 1, limit: number = 20) {
  const skip = (page - 1) * limit;
  
  const [data, total] = await Promise.all([
    this.prisma.[entity].findMany({ skip, take: limit }),
    this.prisma.[entity].count(),
  ]);

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
}
```

---

## 🧪 Testing Modules

### Unit Test Template

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { [Module]Service } from './[module-name].service';
import { PrismaService } from '@/common/database/prisma.service';

describe('[Module]Service', () => {
  let service: [Module]Service;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        [Module]Service,
        {
          provide: PrismaService,
          useValue: {
            [entity]: {
              create: jest.fn(),
              findMany: jest.fn(),
              findUnique: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<[Module]Service>([Module]Service);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a [entity]', async () => {
    const dto = { name: 'Test' };
    jest.spyOn(prisma.[entity], 'create').mockResolvedValue({
      id: '1',
      ...dto,
    });

    const result = await service.create(dto);
    expect(result.name).toBe('Test');
  });
});
```

---

## 📋 Naming Conventions

| Entity | File | Class |
|--------|------|-------|
| User | `user.service.ts` | `UserService` |
| Employee | `employee.service.ts` | `EmployeeService` |
| Controller | `employee.controller.ts` | `EmployeeController` |
| Module | `employee.module.ts` | `EmployeeModule` |
| DTO | `create-employee.dto.ts` | `CreateEmployeeDto` |
| DTO | `update-employee.dto.ts` | `UpdateEmployeeDto` |

---

## 🔗 Module Dependencies

**Always inject dependencies through constructor**:

```typescript
@Injectable()
export class [Module]Service {
  constructor(
    private prisma: PrismaService,
    private otherService: OtherService,
  ) {}
}
```

**Export services from module**:

```typescript
@Module({
  exports: [[Module]Service],
})
export class [Module]Module {}
```

---

## 📊 Module Checklist

When creating a new module, ensure:

- [ ] DTO classes with validation
- [ ] Service with CRUD operations
- [ ] Controller with endpoints
- [ ] Module file importing dependencies
- [ ] Prisma schema updated
- [ ] Database migration created
- [ ] Registered in AppModule
- [ ] API documentation (Swagger)
- [ ] Error handling (NotFoundException, ConflictException)
- [ ] Unit tests
- [ ] Integration tests
- [ ] README with examples

---

**Last Updated**: December 21, 2026
