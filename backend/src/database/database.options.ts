import type { ConfigService } from '@nestjs/config';
import type { EnvironmentVariables } from '../config/env.validation.js';

export function mysqlConnectionOptions(config: ConfigService<EnvironmentVariables, true>) {
  return {
    type: 'mysql' as const,
    host: config.get('DB_HOST', { infer: true }),
    port: config.get('DB_PORT', { infer: true }),
    username: config.get('DB_USERNAME', { infer: true }),
    password: config.get('DB_PASSWORD', { infer: true }),
    database: config.get('DB_NAME', { infer: true }),
    charset: 'utf8mb4_unicode_ci',
    timezone: 'Z',
  };
}
