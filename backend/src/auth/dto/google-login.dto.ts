import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class GoogleLoginDto {
  @ApiPropertyOptional({
    description: 'Google ID Token (JWT credential) từ Google Identity Services',
  })
  @IsOptional()
  @IsString()
  idToken?: string;

  @ApiPropertyOptional({
    description: 'Google OAuth2 Authorization Code từ popup hoặc redirect callback',
  })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({
    description: 'Google OAuth2 Access Token từ popup initTokenClient',
  })
  @IsOptional()
  @IsString()
  accessToken?: string;

  @ApiPropertyOptional({
    description: 'Redirect URI dùng khi đổi Authorization Code (mặc định postmessage)',
  })
  @IsOptional()
  @IsString()
  redirectUri?: string;
}
