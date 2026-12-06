import { IsIn, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

const PUBLIC_PAGES = ['/', '/about', '/isomvn', '/courses', '/library', '/give', '/contact'] as const;

export class RecordPageViewDto {
  @IsUUID('4')
  id: string;

  @IsUUID('4')
  sessionId: string;

  @IsIn(PUBLIC_PAGES)
  path: string;
}

export class TrafficQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsIn([7, 30])
  days = 7;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  page = 1;
}
