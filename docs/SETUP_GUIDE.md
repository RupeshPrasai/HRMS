# HRMS Setup Guide - Complete Installation Instructions

## 🎯 Overview

This guide will walk you through setting up the HRMS (Human Resource Management System) for local development or production deployment.

## 📋 Prerequisites

Before starting, ensure you have:

- **Node.js** (v18+): [Download](https://nodejs.org/)
- **npm** (v8+): Comes with Node.js
- **PostgreSQL** (v13+): [Download](https://www.postgresql.org/)
- **Git**: [Download](https://git-scm.com/)
- **Docker & Docker Compose** (Optional but recommended): [Download](https://www.docker.com/)

## 🚀 Quick Start (Using Docker)

This is the fastest way to get everything running:

### Step 1: Navigate to Infrastructure Directory
```bash
cd infrastructure
```

### Step 2: Start All Services
```bash
docker-compose up -d
```

This will start:
- PostgreSQL (port 5432)
- Redis (port 6379)
- RabbitMQ (port 5672, Management: 15672)
- Keycloak (port 8080)
- MinIO (API: 9000, Console: 9001)
- OpenSearch (port 9200)
- Prometheus (port 9090)
- Grafana (port 3002)

### Step 3: Verify Services
```bash
docker-compose ps

# Should show all containers as "Up"
```

### Step 4: Check Database Connection
```bash
# PostgreSQL is ready when this returns 1
docker exec hrms-postgres pg_isready -U hrms_user -d hrms_db
```

## 🔧 Backend Setup

### Step 1: Navigate to Backend Directory
```bash
cd backend
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Configure Environment Variables
```bash
cp .env.example .env
```

Edit `.env` and update (if using Docker, most defaults work):
```env
DATABASE_URL=postgresql://hrms_user:hrms_password@localhost:5432/hrms_db
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_SECRET=change-me-to-a-secure-random-string
JWT_EXPIRATION=24h
PORT=3001
NODE_ENV=development
```

### Step 4: Setup Prisma and Database
```bash
# Generate Prisma client
npx prisma generate

# Create database schema
npx prisma migrate dev --name init

# Seed sample data (optional)
npx prisma db seed
```

### Step 5: Start Backend Server
```bash
npm run start:dev
```

Expected output:
```
[Nest] 12:34:56 LOG [NestFactory] Starting NestJS application...
🚀 Server is running on http://localhost:3001
📚 API Documentation: http://localhost:3001/api/docs
```

### Step 6: Verify Backend
Open browser and go to: `http://localhost:3001/api/docs`

You should see the Swagger API documentation.

## 🎨 Frontend Setup

### Step 1: Navigate to Frontend Directory
```bash
cd ../frontend
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Configure Environment Variables
```bash
# Create .env.local
echo "NEXT_PUBLIC_API_URL=http://localhost:3001" > .env.local
```

### Step 4: Start Frontend Server
```bash
npm run dev
```

Expected output:
```
▲ Next.js 14.0.0
- Local: http://localhost:3000
```

### Step 5: Verify Frontend
Open browser and go to: `http://localhost:3000`

You should see the HRMS home page.

## 🔑 Service Access

After starting everything, here are the available services:

| Service | URL | Credentials |
|---------|-----|-------------|
| **HRMS Frontend** | http://localhost:3000 | N/A |
| **HRMS API** | http://localhost:3001 | Bearer Token (JWT) |
| **API Docs** | http://localhost:3001/api/docs | N/A |
| **PostgreSQL** | localhost:5432 | hrms_user / hrms_password |
| **Redis** | localhost:6379 | None |
| **RabbitMQ** | localhost:5672 | guest / guest |
| **RabbitMQ Console** | http://localhost:15672 | guest / guest |
| **Keycloak** | http://localhost:8080 | admin / admin |
| **MinIO API** | http://localhost:9000 | minioadmin / minioadmin |
| **MinIO Console** | http://localhost:9001 | minioadmin / minioadmin |
| **OpenSearch** | http://localhost:9200 | None (security disabled) |
| **Prometheus** | http://localhost:9090 | N/A |
| **Grafana** | http://localhost:3002 | admin / admin |

## 📊 Testing API Endpoints

### Register a New User
```bash
curl -X POST http://localhost:3001/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123",
    "first_name": "Test",
    "last_name": "User"
  }'
```

### Login
```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "password": "password123"
  }'
```

### Create an Organization
```bash
# Replace TOKEN with the JWT token from login response
curl -X POST http://localhost:3001/organizations \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{
    "name": "Test Company",
    "email": "company@example.com",
    "phone": "+1234567890",
    "address": "123 Main St",
    "city": "New York",
    "country": "USA"
  }'
```

## 🗄️ Database Management

### View Database Schema
```bash
# From backend directory
npx prisma studio

# Opens browser UI at http://localhost:5555
```

### Reset Database
```bash
# WARNING: This deletes all data
npx prisma migrate reset
```

### Create New Migration
```bash
npx prisma migrate dev --name add_new_feature
```

## 📝 Database Seeding (Optional)

Create a seed script to populate sample data:

```bash
# From backend directory
npx prisma db seed
```

## 🧪 Running Tests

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

## 🚨 Troubleshooting

### PostgreSQL Connection Error
```bash
# Check if PostgreSQL is running
docker ps | grep hrms-postgres

# Check logs
docker logs hrms-postgres

# Verify connection
psql -U hrms_user -d hrms_db -h localhost
```

### Backend Won't Start
```bash
# Check if port 3001 is in use
lsof -i :3001

# Kill process using port 3001
kill -9 <PID>

# Try again
npm run start:dev
```

### Frontend Won't Start
```bash
# Clear Next.js cache
rm -rf .next

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Try again
npm run dev
```

### Database Migration Issues
```bash
# View migration status
npx prisma migrate status

# Reset migrations (WARNING: loses data)
npx prisma migrate reset

# Generate client after schema changes
npx prisma generate
```

## 🛑 Stopping Services

### Stop Docker Containers
```bash
cd infrastructure
docker-compose down

# Optional: Remove volumes (data) too
docker-compose down -v
```

### Stop Backend Server
Press `Ctrl+C` in the terminal

### Stop Frontend Server
Press `Ctrl+C` in the terminal

## 📚 Additional Resources

- [NestJS Documentation](https://docs.nestjs.com/)
- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

## 🆘 Getting Help

If you encounter issues:

1. **Check the logs**: Most services log to stdout/stderr
2. **Verify ports**: Ensure no ports are already in use
3. **Check Docker**: `docker ps` and `docker logs <container>`
4. **Reset everything**: `docker-compose down -v && npm install` and start over
5. **Contact support**: nkrishna@siddharthabiz.com

---

**Last Updated**: December 21, 2026
