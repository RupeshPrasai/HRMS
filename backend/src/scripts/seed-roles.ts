/**
 * Adds any missing roles and permissions, and gives a role to users who have none (if nobody is an
 * administrator, the oldest account not linked to an employee becomes one). Deletes nothing.
 * The API does this on every start; run it by hand when users were added while it was running.
 *
 *   Local:   npm run seed:roles
 *   Server:  docker exec hrms-api-prod node dist/scripts/seed-roles.js
 */
import { PrismaClient } from '@prisma/client';
import { BootstrapService } from '../common/auth/bootstrap.service';

const prisma = new PrismaClient();

new BootstrapService(prisma as any)
  .onApplicationBootstrap()
  .then(() => console.log('Roles and permissions are up to date.'))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
