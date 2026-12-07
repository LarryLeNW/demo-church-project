import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { validateEnv, type EnvironmentVariables } from '../config/env.validation.js';
import { mysqlConnectionOptions } from './database.options.js';
import { ProvisionAdmin1796544000000 } from './migrations/1796544000000-provision-admin.js';
import { CreateWebsitePages1796656000000 } from './migrations/1796656000000-create-website-pages.js';

async function runMigrations(): Promise<void> {
  const config = new ConfigService<EnvironmentVariables, true>(validateEnv(process.env));
  const dataSource = new DataSource({
    ...mysqlConnectionOptions(config),
    migrations: [ProvisionAdmin1796544000000, CreateWebsitePages1796656000000],
  });

  await dataSource.initialize();
  try {
    const migrations = await dataSource.runMigrations();
    for (const migration of migrations) console.log(`Đã chạy migration ${migration.name}`);
    if (migrations.length === 0) console.log('Không có migration mới.');
  } finally {
    await dataSource.destroy();
  }
}

runMigrations().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Không thể chạy migration.');
  process.exitCode = 1;
});
