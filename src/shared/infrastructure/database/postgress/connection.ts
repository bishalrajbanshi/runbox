import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../../../generated/prisma/client.js';

@Injectable()
export class PostgresConnection implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('DatabaseModule');
  readonly client: PrismaClient;

  constructor(config: ConfigService) {
    const adapter = new PrismaPg({
      connectionString: config.getOrThrow<string>('DATABASE_URL'),
    });
    this.client = new PrismaClient({ adapter });
  }

  async onModuleInit(): Promise<void> {
    this.logger.log('Initializing PostgreSQL connection...');

    try {
      await this.client.$connect();
      const result = await this.client.$queryRaw<Array<{ result: number }>>`SELECT 1 AS result`;
      if (result[0]?.result !== 1) {
        throw new Error('PostgreSQL connectivity check returned an unexpected result');
      }

      this.logger.log('PostgreSQL connection established successfully.');
    } catch (error) {
      this.logger.error('Failed to connect to PostgreSQL.');
      this.logger.error(`Database connection error: ${safeErrorMessage(error)}`);

      try {
        await this.client.$disconnect();
      } catch (disconnectError) {
        this.logger.error(`Database cleanup error: ${safeErrorMessage(disconnectError)}`);
      }

      throw error;
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.$disconnect();
  }
}

function safeErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) {
    return 'Unknown database connection error';
  }

  return error.message
    .replace(/postgres(?:ql)?:\/\/[^\s"'<>]+/gi, '[redacted PostgreSQL connection string]')
    .replace(/(password\s*[:=]\s*)[^\s,;]+/gi, '$1[redacted]');
}
