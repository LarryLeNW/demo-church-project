import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LibraryResource } from './entities/library-resource.entity.js';
import { LibraryController } from './library.controller.js';
import { LibrarySeedService } from './library-seed.service.js';
import { LibraryService } from './library.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([LibraryResource])],
  controllers: [LibraryController],
  providers: [LibraryService, LibrarySeedService],
  exports: [LibraryService],
})
export class LibraryModule {}
