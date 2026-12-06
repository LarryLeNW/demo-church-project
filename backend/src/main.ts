import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { MEDIA_DIRECTORY, MEDIA_URL } from './common/media/media-upload.interceptor.js';
import { EnvironmentVariables, NodeEnv } from './config/env.validation.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService<EnvironmentVariables, true>);
  const logger = new Logger('TeacherLMS');

  const prefix = config.get('API_PREFIX', { infer: true });
  const port = config.get('PORT', { infer: true });
  const allowedOrigins = config
    .get('CORS_ORIGIN', { infer: true })
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.setGlobalPrefix(prefix);
  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || config.get('NODE_ENV', { infer: true }) !== NodeEnv.Production) {
        callback(null, true);
        return;
      }
      callback(null, allowedOrigins.length === 0 || allowedOrigins.includes(origin));
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept', 'Authorization', 'X-Requested-With'],
  });
  app.enableShutdownHooks();
  app.useStaticAssets(MEDIA_DIRECTORY, {
    prefix: MEDIA_URL,
    index: false,
    dotfiles: 'deny',
    setHeaders: (response) => response.setHeader('X-Content-Type-Options', 'nosniff'),
  });

  // Khởi tạo tài liệu API Swagger ở môi trường phát triển
  if (config.get('NODE_ENV', { infer: true }) !== NodeEnv.Production) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('Church LMS & Discipleship API')
        .setDescription(
          'API hệ thống Quản trị Hội thánh, Đào tạo Môn đồ hóa, Trường Chúa Nhật & Dâng hiến trực tuyến (US Market)',
        )
        .setVersion('1.0')
        .addBearerAuth()
        .build(),
    );
    SwaggerModule.setup('docs', app, document, {
      swaggerOptions: { persistAuthorization: true },
    });
  }

  await app.listen(port);
  logger.log(
    `API sẵn sàng tại http://localhost:${port}/${prefix} (Swagger Docs: http://localhost:${port}/docs)`,
  );
}

await bootstrap();
