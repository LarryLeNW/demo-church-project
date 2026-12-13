import { Body, Controller, Get, Param, ParseEnumPipe, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { UploadMedia } from '../common/media/media-upload.interceptor.js';
import { PublishWebsiteContentDto } from './publish-website-content.dto.js';
import { WebsiteContentService } from './website-content.service.js';
import { WebsitePageKey } from './website-page.entity.js';

const WEBSITE_MEDIA = { heroVideoUrl: 'video', heroPosterUrl: 'image' } as const;

@ApiTags('Website Content')
@Controller('website-content')
export class WebsiteContentController {
  constructor(private readonly websiteContent: WebsiteContentService) {}

  @Public()
  @Get(':page')
  getPublished(@Param('page', new ParseEnumPipe(WebsitePageKey)) page: WebsitePageKey) {
    return this.websiteContent.getPublished(page);
  }

  @ApiBearerAuth()
  @Roles(Role.Admin)
  @UploadMedia(WEBSITE_MEDIA)
  @Put(':page')
  publish(
    @Param('page', new ParseEnumPipe(WebsitePageKey)) page: WebsitePageKey,
    @Body() input: PublishWebsiteContentDto,
  ) {
    return this.websiteContent.publish(page, input);
  }
}
