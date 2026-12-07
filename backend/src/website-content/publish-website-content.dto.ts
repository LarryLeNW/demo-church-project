import { Type } from 'class-transformer';
import { IsDefined, IsInt, IsObject, Max, Min, ValidateNested } from 'class-validator';
import type { WebsiteTranslations } from './website-page.entity.js';

class WebsiteTranslationsDto implements WebsiteTranslations {
  @IsObject()
  vi!: Record<string, string>;

  @IsObject()
  en!: Record<string, string>;
}

export class PublishWebsiteContentDto {
  @IsInt()
  @Min(0)
  @Max(4_294_967_294)
  revision!: number;

  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => WebsiteTranslationsDto)
  content!: WebsiteTranslationsDto;
}
