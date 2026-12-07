import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WebsiteContentController } from './website-content.controller.js';
import { WebsiteContentService } from './website-content.service.js';
import { WebsitePage } from './website-page.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([WebsitePage])],
  controllers: [WebsiteContentController],
  providers: [WebsiteContentService],
})
export class WebsiteContentModule {}
