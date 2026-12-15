import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DatabaseModule } from './shared/infrastructure/database/postgress/database.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (environment: Record<string, unknown>) => {
        const connectionString = environment.DATABASE_URL;
        if (typeof connectionString !== 'string' || connectionString.trim() === '') {
          throw new Error('DATABASE_URL is required');
        }

        let url: URL;
        try {
          url = new URL(connectionString);
        } catch {
          throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL');
        }

        if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname) {
          throw new Error('DATABASE_URL must use the postgres:// or postgresql:// protocol');
        }

        return environment;
      },
    }),
    DatabaseModule,
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'runbox',
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
