import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { User } from '../users/entities/user.entity.js';
import { AuthService } from './auth.service.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { GoogleLoginDto } from './dto/google-login.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RequestPasswordlessLoginDto } from './dto/request-passwordless-login.dto.js';
import { RefreshTokenDto } from './dto/refresh.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { VerifyEmailCodeDto } from './dto/verify-email-code.dto.js';

@ApiTags('Authentication & Identity')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Đăng ký tài khoản học viên mới' })
  @ApiResponse({ status: 201, description: 'Đăng ký thành công, trả về user và tokens' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Public()
  @Post('login/passwordless/request')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request an email code to sign in without a password' })
  requestPasswordlessLogin(@Body() dto: RequestPasswordlessLoginDto) {
    return this.authService.requestPasswordlessLogin(dto);
  }

  @Public()
  @Post('login/passwordless/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify the email sign-in code' })
  verifyPasswordlessLogin(@Body() dto: VerifyEmailCodeDto) {
    return this.authService.verifyPasswordlessLogin(dto);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Đăng nhập vào hệ thống' })
  @ApiResponse({ status: 200, description: 'Đăng nhập thành công, trả về user và tokens' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Public()
  @Get('google/config')
  @ApiOperation({ summary: 'Kiểm tra cấu hình đăng nhập Google OAuth cho frontend' })
  @ApiResponse({ status: 200, description: 'Trạng thái bật/tắt Google OAuth và clientId công khai' })
  googleConfig() {
    return this.authService.getGoogleAuthConfig();
  }

  @Public()
  @Post('google')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Đăng nhập hoặc tự động đăng ký bằng tài khoản Google' })
  @ApiResponse({ status: 200, description: 'Xác thực Google thành công, trả về user và tokens' })
  googleLogin(@Body() dto: GoogleLoginDto) {
    return this.authService.googleLogin(dto);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Xoay vòng Refresh Token để nhận cặp token mới' })
  @ApiResponse({ status: 200, description: 'Cấp cặp token mới thành công' })
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Đăng xuất và thu hồi Refresh Token' })
  @ApiResponse({ status: 204, description: 'Đăng xuất thành công' })
  logout(@CurrentUser('id') userId: string) {
    return this.authService.logout(userId);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Lấy thông tin tài khoản hiện tại' })
  @ApiResponse({ status: 200, description: 'Thông tin hồ sơ người dùng' })
  me(@CurrentUser() user: User) {
    return user;
  }

  @Patch('password')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Đổi mật khẩu người dùng và cấp phiên mới' })
  @ApiResponse({ status: 200, description: 'Đổi mật khẩu thành công, các token hiện tại đã được xoay vòng' })
  changePassword(
    @CurrentUser('id') userId: string,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(userId, dto);
  }
}
