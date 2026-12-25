# HRMS Quick Reference Guide

**Keep this handy while developing!**

---

## 🚀 Starting Services

### Docker Everything
```bash
cd infrastructure
docker-compose up -d          # Start all services
docker-compose ps             # Check status
docker-compose logs -f        # Watch logs
docker-compose down           # Stop all
```

### Backend Only
```bash
cd backend
npm install                   # First time only
npm run start:dev            # Start dev server (port 3001)
npm test                     # Run tests
npm run build                # Production build
```

### Frontend Only
```bash
cd frontend
npm install                   # First time only
npm run dev                  # Start dev server (port 3000)
npm run build                # Production build
npm start                    # Run production build
```

---

## 🔧 Database Commands

```bash
cd backend

# View database with UI
npx prisma studio

# Create migration after schema change
npx prisma migrate dev --name add_new_field

# Reset database (WARNING: loses data)
npx prisma migrate reset

# Generate Prisma client
npx prisma generate

# View migration status
npx prisma migrate status
```

---

## 🌐 Service URLs

| Service | URL | User | Pass |
|---------|-----|------|------|
| Frontend | http://localhost:3000 | — | — |
| Backend API | http://localhost:3001 | — | — |
| API Docs | http://localhost:3001/api/docs | — | — |
| Keycloak | http://localhost:8080 | admin | admin |
| PostgreSQL | localhost:5432 | hrms_user | hrms_password |
| Redis | localhost:6379 | — | — |
| RabbitMQ | http://localhost:15672 | guest | guest |
| MinIO | http://localhost:9001 | minioadmin | minioadmin |
| Grafana | http://localhost:3002 | admin | admin |

---

## 📝 API Quick Examples

### Register & Login
```bash
# Register
curl -X POST http://localhost:3001/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"user1","email":"user1@test.com","password":"pass123"}'

# Login (copy the accessToken)
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"user1","password":"pass123"}'

# Use token in requests
curl -H "Authorization: Bearer YOUR_TOKEN" http://localhost:3001/auth/me
```

### Create Organization
```bash
curl -X POST http://localhost:3001/organizations \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Company",
    "email": "company@example.com",
    "address": "123 Main St",
    "city": "Boston"
  }'
```

### Create Department
```bash
curl -X POST http://localhost:3001/departments \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Engineering",
    "code": "ENG",
    "company_id": "COMPANY_ID"
  }'
```

### Create Employee
```bash
curl -X POST http://localhost:3001/employees \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "first_name": "John",
    "last_name": "Doe",
    "email": "john@example.com",
    "company_id": "COMPANY_ID",
    "department_id": "DEPT_ID",
    "job_title": "Engineer",
    "joined_date": "2024-01-01",
    "employment_type": "FULL_TIME"
  }'
```

---

## 📂 Project Structure Cheat Sheet

```
Backend Route → Logic Flow:

GET /employees/:id
  ↓
EmployeeController.findOne()
  ↓
EmployeeService.findOne()
  ↓
prisma.employee.findUnique()
  ↓
PostgreSQL Database
  ↓
Return with relations (dept, manager, etc.)
```

---

## 🔧 Module Template (Quick Copy)

### Create new module in 3 files:

**1. DTO** (`src/modules/feature/dto/create-feature.dto.ts`):
```typescript
import { IsString } from 'class-validator';

export class CreateFeatureDto {
  @IsString()
  name: string;
}
```

**2. Service** (`src/modules/feature/feature.service.ts`):
```typescript
import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';

@Injectable()
export class FeatureService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    return this.prisma.feature.create({ data });
  }

  async findAll() {
    return this.prisma.feature.findMany();
  }
}
```

**3. Controller** (`src/modules/feature/feature.controller.ts`):
```typescript
import { Controller, Get, Post, Body } from '@nestjs/common';
import { FeatureService } from './feature.service';

@Controller('features')
export class FeatureController {
  constructor(private service: FeatureService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Post()
  create(@Body() data: any) {
    return this.service.create(data);
  }
}
```

**Then:** Create `.module.ts`, register in `app.module.ts`, add to Prisma schema

---

## 🧪 Testing Quick Commands

```bash
# Backend
cd backend
npm test                        # Run all tests
npm test -- --watch           # Watch mode
npm test -- --coverage        # Coverage report
npm test -- employee.service  # Specific file

# Frontend
cd frontend
npm test                       # Run tests
npm run build                  # Build & check for errors
npm run type-check           # TypeScript check only
```

---

## 🐛 Common Errors & Fixes

### Error: "Cannot find module '@/common/database/prisma.service'"
**Fix**: Check imports are using correct path alias. Verify `tsconfig.json` paths.

### Error: "PrismaService is not defined"
**Fix**: Import and add to module imports:
```typescript
import { PrismaModule } from '@/common/database/prisma.module';

@Module({
  imports: [PrismaModule],
})
```

### Error: "Port 3001 already in use"
**Fix**:
```bash
# Windows
netstat -ano | findstr :3001
taskkill /PID <PID> /F

# Mac/Linux
lsof -i :3001
kill -9 <PID>
```

### Error: "Cannot connect to PostgreSQL"
**Fix**:
```bash
docker-compose ps              # Check if running
docker-compose logs postgres   # Check logs
docker exec hrms-postgres psql -U hrms_user -d hrms_db -c "SELECT 1"
```

### Error: "Prisma Migration Failed"
**Fix**:
```bash
npx prisma migrate status      # Check status
npx prisma db push --skip-generate  # Try push instead
npx prisma migrate reset       # Last resort (loses data!)
```

---

## 📊 Database Schema Quick View

### Core Entities & Fields

**Employee** (20+ fields):
- id, first_name, last_name, email
- company_id, department_id, branch_id
- job_title, job_level, employment_type, employment_status
- joined_date, resignation_date
- reporting_to_id (manager)
- Personal & contact info, addresses

**Department** (8 fields):
- id, name, code, company_id, branch_id
- parent_id (for hierarchy), manager_id
- is_active

**Company** (12 fields):
- id, name, code, organization_id
- Registration, tax, industry, business type
- Address, contact, website
- Fiscal year, currency, timezone

**Organization** (8 fields):
- id, name, email, phone
- Address info, logo_url, website

---

## 🎯 Development Workflow

### Adding a New Feature

1. **Plan** → Design API endpoints and database changes
2. **Database** → Update `schema.prisma` → Run migration
3. **Backend**
   - Create DTOs
   - Create Service with business logic
   - Create Controller with endpoints
   - Create Module
   - Register in `app.module.ts`
4. **Test** → Run backend tests
5. **Frontend**
   - Create API client methods
   - Create UI components
   - Connect to store/state
6. **Test** → Manual testing + unit tests
7. **Commit** → Git commit with message

---

## 🔐 JWT Token Usage

```typescript
// Decode token to see claims
const payload = jwt_decode(token);
console.log(payload);  // { sub, email, username, iat, exp }

// Check expiration
const isExpired = payload.exp * 1000 < Date.now();

// Token in localStorage
localStorage.setItem('token', response.accessToken);
localStorage.getItem('token');
localStorage.removeItem('token');
```

---

## 🚨 Before Committing

```bash
# Backend
cd backend
npm run lint                   # Fix style issues
npm test                       # Run tests
npm run build                  # Check for build errors

# Frontend
cd frontend
npm run lint                   # Fix style issues
npm run type-check            # TypeScript check
npm run build                  # Check for build errors

# Git
git status                     # Check changes
git add .                      # Stage files
git commit -m "feature: add X" # Commit
git push                       # Push to remote
```

---

## 📚 Documentation Files

| File | Contains |
|------|----------|
| `README.md` | Project overview |
| `TECHNOLOGY_STACK.md` | Why each technology |
| `docs/SETUP_GUIDE.md` | Installation steps |
| `docs/API_GUIDE.md` | All API endpoints |
| `docs/MODULE_ARCHITECTURE.md` | How to build modules |
| `PROJECT_STRUCTURE_SUMMARY.md` | File inventory |
| `QUICK_REFERENCE.md` | This file! |

---

## 💡 Pro Tips

1. **Use Prisma Studio** while developing: `npx prisma studio`
2. **Check API Docs** at: http://localhost:3001/api/docs
3. **Use Query Params** for filtering: `/employees?companyId=X&departmentId=Y`
4. **Test with Postman/Insomnia** before frontend
5. **Keep DTOs minimal** - only required fields
6. **Index frequently queried fields** in Prisma
7. **Use meaningful variable names** - read the code after 6 months!
8. **Write tests as you code** - not after
9. **Commit often** - easier to find bugs
10. **Document edge cases** - future you will thank you

---

## 🆘 Getting Help

1. **Check the docs** → `/docs` directory
2. **Search stack trace** → Usually tells you what's wrong
3. **Check database** → `npx prisma studio`
4. **Review similar code** → Look at existing modules
5. **Ask on team chat** → Someone probably solved it
6. **Contact**: nkrishna@siddharthabiz.com

---

**Last Updated**: December 21, 2026
**Keep this window open while developing!**
