# HRMS - Enterprise Human Resource Management System

A complete, scalable HR management system designed for organizations with 20,000+ employees.

## 📋 Project Overview

This is an enterprise-grade HRMS built with modern technologies:
- **Frontend**: Next.js + TypeScript + Tailwind CSS
- **Backend**: NestJS + TypeScript + Prisma ORM
- **Database**: PostgreSQL
- **Cache**: Redis
- **Queue**: RabbitMQ
- **Authentication**: JWT + Keycloak (optional)
- **Deployment**: Docker + Kubernetes

## 🗂️ Project Structure

```
HRMS/
├── backend/                    # NestJS Backend
│   ├── src/
│   │   ├── main.ts            # Application entry point
│   │   ├── app.module.ts      # Root module
│   │   ├── common/            # Shared utilities, database, middleware
│   │   │   └── database/
│   │   │       ├── prisma.service.ts
│   │   │       └── prisma.module.ts
│   │   └── modules/           # Feature modules
│   │       ├── auth/          # Authentication
│   │       ├── organization/  # Organizations & Companies
│   │       ├── employee/      # Employee Management
│   │       └── department/    # Department Management
│   ├── prisma/
│   │   └── schema.prisma      # Database schema
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
│
├── frontend/                  # Next.js Frontend
│   ├── src/
│   │   ├── app/              # Next.js app directory
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── auth/         # Auth pages
│   │   │   ├── dashboard/    # Dashboard pages
│   │   │   └── employees/    # Employee pages
│   │   ├── components/       # Reusable React components
│   │   ├── lib/              # Utilities and API client
│   │   ├── stores/           # Zustand state management
│   │   └── hooks/            # Custom React hooks
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   └── next.config.js
│
├── shared/                    # Shared types and utilities
├── infrastructure/            # Docker, K8s, Terraform configs
├── docs/                      # Documentation
└── TECHNOLOGY_STACK.md        # Tech stack documentation
```

## 🚀 Getting Started

### Prerequisites

- Node.js >= 18
- PostgreSQL >= 13
- Redis (optional, for caching)
- RabbitMQ (optional, for background jobs)

### Backend Setup

1. **Install dependencies**
   ```bash
   cd backend
   npm install
   ```

2. **Setup environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your database and service configurations
   ```

3. **Setup Prisma**
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   ```

4. **Run development server**
   ```bash
   npm run start:dev
   ```

   The API will be available at `http://localhost:3001`
   - Swagger docs: `http://localhost:3001/api/docs`

### Frontend Setup

1. **Install dependencies**
   ```bash
   cd frontend
   npm install
   ```

2. **Run development server**
   ```bash
   npm run dev
   ```

   The app will be available at `http://localhost:3000`

## 📚 Core Modules

### 1. Authentication Module
- User registration and login
- JWT token management
- Role-based access control (RBAC)
- MFA support (planned)

### 2. Organization Module
- Organization management
- Company creation and management
- Branch management
- Multi-tenancy support

### 3. Employee Module
- Employee profile management
- Employment history tracking
- Emergency contacts
- Family member information
- Document management

### 4. Department Module
- Department hierarchy
- Department statistics
- Manager relationships
- Organizational structure

### 5. Additional Modules (Coming Soon)
- Attendance & Shift Management
- Leave Management
- Payroll Processing
- Recruitment
- Performance Management
- Workflow & Approvals
- Notifications
- Reporting & Analytics

## 🏗️ Database Schema

The database schema includes the following key entities:

### Organizations
- Organization details and metadata
- Multiple companies per organization

### Companies
- Company information
- Financial year and currency settings
- Relationship to organization

### Branches
- Physical office locations
- Address and contact information
- Relationship to company

### Departments
- Department hierarchy (supports sub-departments)
- Manager assignments
- Department statistics

### Employees
- Complete employee profile
- Employment type and status
- Address information
- Family and emergency contacts
- Reporting structure

### Documents
- Employee documents (resumes, contracts, etc.)
- File storage references
- Verification status

### Users & Access
- User accounts
- Roles and permissions
- Audit logging

## 🔧 Configuration

### Backend Environment Variables

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/hrms_db

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRATION=24h

# Server
PORT=3001
NODE_ENV=development
```

### Frontend Environment Variables

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## 🧪 Testing

### Backend Tests
```bash
cd backend
npm test                 # Run all tests
npm run test:watch      # Watch mode
npm run test:cov        # Coverage report
```

### Frontend Tests
```bash
cd frontend
npm test
```

## 📦 Building for Production

### Backend
```bash
cd backend
npm run build
npm run start:prod
```

### Frontend
```bash
cd frontend
npm run build
npm run start
```

## 🐳 Docker Setup

A complete Docker Compose setup is available in `infrastructure/docker-compose.yml` that includes:
- PostgreSQL
- Redis
- RabbitMQ
- Keycloak (Identity Management)
- OpenSearch (Search)
- MinIO (Object Storage)

```bash
# Start all services
docker-compose -f infrastructure/docker-compose.yml up -d

# Stop all services
docker-compose -f infrastructure/docker-compose.yml down
```

## 🔐 Security

- **Authentication**: JWT-based with optional SSO via Keycloak
- **Authorization**: Role-based access control (RBAC) with CASL
- **Database Security**: PostgreSQL Row Level Security (RLS)
- **API Security**: Rate limiting, CORS, input validation
- **Audit Logging**: Complete audit trail for all changes

## 📊 API Documentation

Swagger/OpenAPI documentation is available at:
- Development: `http://localhost:3001/api/docs`
- Production: `{BASE_URL}/api/docs`

## 🚦 API Endpoints Overview

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user
- `GET /auth/me` - Get current user

### Organizations
- `GET /organizations` - List organizations
- `POST /organizations` - Create organization
- `GET /organizations/:id` - Get organization details
- `PATCH /organizations/:id` - Update organization
- `DELETE /organizations/:id` - Delete organization

### Companies
- `GET /organizations/:organizationId/companies` - List companies
- `POST /organizations/:organizationId/companies` - Create company
- `GET /organizations/:organizationId/companies/:id` - Get company
- `PATCH /organizations/:organizationId/companies/:id` - Update company

### Departments
- `GET /departments` - List departments
- `POST /departments` - Create department
- `GET /departments/:id` - Get department
- `PATCH /departments/:id` - Update department
- `DELETE /departments/:id` - Delete department
- `GET /departments/company/:companyId/hierarchy` - Get hierarchy
- `GET /departments/:id/stats` - Get statistics

### Employees
- `GET /employees` - List employees
- `POST /employees` - Create employee
- `GET /employees/:id` - Get employee
- `PATCH /employees/:id` - Update employee
- `DELETE /employees/:id` - Delete employee
- `GET /employees/:id/direct-reports` - Get direct reports
- `GET /employees/department/:departmentId/headcount` - Get headcount

## 📈 Deployment

### Kubernetes Deployment
Kubernetes manifests are available in `infrastructure/k8s/`

### CI/CD Pipeline
GitHub Actions workflow is configured in `.github/workflows/`

## 🤝 Contributing

1. Create a feature branch: `git checkout -b feature/my-feature`
2. Make your changes
3. Commit: `git commit -am 'Add feature'`
4. Push: `git push origin feature/my-feature`
5. Create a Pull Request

## 📝 License

Proprietary - All rights reserved

## 📧 Support

For support, please contact: nkrishna@siddharthabiz.com

---

**Last Updated**: December 21, 2026
**Version**: 1.0.0 (Initial Setup)
