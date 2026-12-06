import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EnvironmentVariables } from '../config/env.validation.js';
import { mysqlConnectionOptions } from './database.options.js';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<EnvironmentVariables, true>) => ({
        ...mysqlConnectionOptions(config),
        autoLoadEntities: true,
        synchronize: config.get('DB_SYNCHRONIZE', { infer: true }),
        logging: config.get('DB_LOGGING', { infer: true }),
      }),
    }),
  ],
})
export class DatabaseModule {}
