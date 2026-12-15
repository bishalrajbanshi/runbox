import { Module } from '@nestjs/common';
import { PostgresConnection } from './connection.js';

@Module({
  providers: [PostgresConnection],
  exports: [PostgresConnection],
})
export class DatabaseModule {}
