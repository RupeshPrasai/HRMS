import { ArgumentsHost, CallHandler, Catch, ConflictException, ExecutionContext, Injectable, NestInterceptor, NotFoundException } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '@prisma/client';
import { from, mergeMap } from 'rxjs';
import { saveAudit } from './database/data-hooks';
import { PrismaService } from './database/prisma.service';
import { requestContext } from './request-context';

/** Saves audit rows held back during a transaction, only when the request succeeded. */
@Injectable()
export class AuditFlushInterceptor implements NestInterceptor {
  constructor(private prisma: PrismaService) {}

  intercept(_context: ExecutionContext, next: CallHandler) {
    return next.handle().pipe(
      mergeMap((result) =>
        from(
          (async () => {
            const store = requestContext.getStore();
            if (store?.pendingAudit.length) await saveAudit(this.prisma, store, store.pendingAudit.splice(0));
            return result;
          })(),
        ),
      ),
    );
  }
}

/** A row outside the user's scope looks the same as a missing one. */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter extends BaseExceptionFilter {
  catch(error: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    if (error.code === 'P2025') return super.catch(new NotFoundException('Record not found'), host);
    if (error.code === 'P2002') return super.catch(new ConflictException('A record with these values already exists'), host);
    if (error.code === 'P2003') return super.catch(new ConflictException('This record is still in use'), host);
    return super.catch(error, host);
  }
}
