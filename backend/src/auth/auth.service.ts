import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { OAuth2Client } from 'google-auth-library';
import { createHash, createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { DataSource, Repository } from 'typeorm';
import { EnvironmentVariables, NodeEnv } from '../config/env.validation.js';
import { PASSWORD_SALT_ROUNDS } from '../users/admin-seed.service.js';
import { User } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { AuthEmailChallenge } from './entities/auth-email-challenge.entity.js';
import { EmailChallengePurpose } from './enums/email-challenge-purpose.enum.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { GoogleLoginDto } from './dto/google-login.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { RequestPasswordlessLoginDto } from './dto/request-passwordless-login.dto.js';
import { VerifyEmailCodeDto } from './dto/verify-email-code.dto.js';
import type {
  AuthTokens,
  JwtPayload,
} from './interfaces/jwt-payload.interface.js';

export type AuthResult = { user: User; tokens: AuthTokens };

type VerifiedGoogleProfile = {
  googleId: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly challengeTtlMs = 10 * 60 * 1000;
  private readonly challengeCooldownMs = 60 * 1000;
  private readonly maxChallengeAttempts = 5;

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService<EnvironmentVariables, true>,
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @InjectRepository(AuthEmailChallenge)
    @Optional() private readonly challengeRepo?: Repository<AuthEmailChallenge>,
  ) {}

  private get authDataSource() {
    if (!this.dataSource) throw new ServiceUnavailableException('Email authentication storage is unavailable.');
    return this.dataSource;
  }

  private get authChallengeRepo() {
    if (!this.challengeRepo) throw new ServiceUnavailableException('Email authentication storage is unavailable.');
    return this.challengeRepo;
  }

  async register(dto: RegisterDto): Promise<AuthResult> {
    const username = dto.username.toLowerCase().trim();
    if (await this.usersService.existsByUsername(username)) {
      throw new ConflictException('Tên đăng nhập này đã được sử dụng.');
    }

    const user = await this.usersService.create({
      email: null,
      username,
      passwordHash: await this.hashPassword(dto.password),
      fullName: username,
    });

    const tokens = await this.issueTokens(user);
    await this.usersService.markLogin(user.id);
    return { user, tokens };
  }

  async requestPasswordlessLogin(dto: RequestPasswordlessLoginDto) {
    const email = dto.email.toLowerCase().trim();
    const user = await this.usersService.findByEmail(email);
    if (!user?.isActive) return this.acceptedEmailCodeResponse();
    return this.startEmailChallenge({ email, purpose: EmailChallengePurpose.Login, fullName: user.fullName, phone: null });
  }

  async verifyPasswordlessLogin(dto: VerifyEmailCodeDto): Promise<AuthResult> {
    const email = dto.email.toLowerCase().trim();
    const outcome = await this.authDataSource.transaction(async (manager) => {
      const challenges = manager.getRepository(AuthEmailChallenge);
      const challenge = await challenges.findOne({
        where: { email, purpose: EmailChallengePurpose.Login },
        lock: { mode: 'pessimistic_write' },
      });
      if (!challenge) return { error: 'invalid' as const };
      if (challenge.expiresAt.getTime() <= Date.now() || challenge.attempts >= this.maxChallengeAttempts) {
        await challenges.delete({ id: challenge.id });
        return { error: 'invalid' as const };
      }
      if (!this.challengeCodeMatches(challenge, dto.code)) {
        challenge.attempts += 1;
        if (challenge.attempts >= this.maxChallengeAttempts) await challenges.delete({ id: challenge.id });
        else await challenges.save(challenge);
        return { error: 'invalid' as const };
      }

      const user = await manager.getRepository(User).findOneBy({ email });
      await challenges.delete({ id: challenge.id });
      return user?.isActive ? { user } : { error: 'invalid' as const };
    });

    if ('error' in outcome) throw new UnauthorizedException('The verification code is invalid or has expired.');
    const tokens = await this.issueTokens(outcome.user);
    await this.usersService.markLogin(outcome.user.id);
    return { user: await this.usersService.findById(outcome.user.id), tokens };
  }

  private acceptedEmailCodeResponse() {
    return { accepted: true, message: 'If the account can sign in by email, a verification code will be sent.' };
  }

  private async startEmailChallenge(input: {
    email: string;
    purpose: EmailChallengePurpose;
    fullName: string;
    phone: string | null;
  }) {
    const existing = await this.authChallengeRepo.findOneBy({ email: input.email, purpose: input.purpose });
    const now = new Date();
    if (existing && now.getTime() - existing.sentAt.getTime() < this.challengeCooldownMs) {
      if (input.purpose === EmailChallengePurpose.Login) return this.acceptedEmailCodeResponse();
      throw new HttpException('Please wait before requesting another verification code.', HttpStatus.TOO_MANY_REQUESTS);
    }

    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const expiresAt = new Date(now.getTime() + this.challengeTtlMs);
    const previewOnly = await this.sendEmailChallenge(input.email, input.fullName, code, input.purpose);
    const challenge = existing ?? this.authChallengeRepo.create();
    Object.assign(challenge, {
      email: input.email,
      purpose: input.purpose,
      codeHash: this.hashChallengeCode(input.email, input.purpose, code),
      fullName: input.purpose === EmailChallengePurpose.Registration ? input.fullName : null,
      phone: input.purpose === EmailChallengePurpose.Registration ? input.phone : null,
      expiresAt,
      sentAt: now,
      attempts: 0,
    });
    await this.authChallengeRepo.save(challenge);

    if (input.purpose === EmailChallengePurpose.Login) {
      return {
        ...this.acceptedEmailCodeResponse(),
        expiresAt: expiresAt.toISOString(),
        ...(previewOnly ? { previewCode: code } : {}),
      };
    }
    return {
      accepted: true,
      expiresAt: expiresAt.toISOString(),
      ...(previewOnly ? { previewCode: code } : {}),
    };
  }

  private async sendEmailChallenge(email: string, fullName: string, code: string, purpose: EmailChallengePurpose) {
    const apiKey = this.config.get('RESEND_API_KEY', { infer: true })?.trim();
    if (!apiKey) {
      if (this.config.get('NODE_ENV', { infer: true }) === NodeEnv.Production) {
        throw new ServiceUnavailableException('Passwordless email delivery is not configured.');
      }
      return true;
    }

    const configuredFrom = this.config.get('RESEND_FROM_EMAIL', { infer: true })?.trim();
    const from = configuredFrom || (this.config.get('NODE_ENV', { infer: true }) === NodeEnv.Production
      ? null
      : 'Spiritual Advance Ministry <onboarding@resend.dev>');
    if (!from) throw new ServiceUnavailableException('Configure RESEND_FROM_EMAIL to send verification emails.');

    const isRegistration = purpose === EmailChallengePurpose.Registration;
    const safeName = fullName.replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[character] ?? character);
    let response: Response;
    try {
      response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from,
          to: [email],
          subject: isRegistration ? 'Verify your SAM account' : 'Your SAM sign-in code',
          html: `<p>Hello ${safeName || 'there'},</p><p>Your Spiritual Advance Ministry verification code is:</p><p style="font-size:28px;font-weight:700;letter-spacing:8px">${code}</p><p>This code expires in 10 minutes. If you did not request it, you can ignore this email.</p>`,
        }),
      });
    } catch {
      throw new ServiceUnavailableException('Unable to send the verification email right now.');
    }
    if (!response.ok) {
      this.logger.error(`Resend rejected an auth email with status ${response.status}.`);
      throw new ServiceUnavailableException('Unable to send the verification email right now.');
    }
    return false;
  }

  private hashChallengeCode(email: string, purpose: EmailChallengePurpose, code: string) {
    const secret = this.config.get('JWT_REFRESH_SECRET', { infer: true });
    return createHmac('sha256', secret).update(`${purpose}:${email}:${code}`).digest('hex');
  }

  private challengeCodeMatches(challenge: AuthEmailChallenge, code: string) {
    const expected = Buffer.from(challenge.codeHash, 'hex');
    const actual = Buffer.from(this.hashChallengeCode(challenge.email, challenge.purpose, code), 'hex');
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const username = dto.username.toLowerCase().trim();
    const user = await this.usersService.findByUsernameWithSecrets(username)
      ?? await this.usersService.findByEmailWithSecrets(username);

    if (!user) {
      throw new UnauthorizedException('Tên đăng nhập hoặc mật khẩu không chính xác');
    }

    if (!user.passwordHash) {
      throw new UnauthorizedException(
        'This account has no password. Sign in with an email code or continue with Google.',
      );
    }

    if (!(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Tên đăng nhập hoặc mật khẩu không chính xác');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên');
    }

    const tokens = await this.issueTokens(user);
    await this.usersService.markLogin(user.id);
    return { user: await this.usersService.findById(user.id), tokens };
  }

  getGoogleAuthConfig() {
    const clientId = this.config.get('GOOGLE_CLIENT_ID', { infer: true })?.trim() || null;
    return {
      enabled: Boolean(clientId),
      clientId,
    };
  }

  async googleLogin(dto: GoogleLoginDto): Promise<AuthResult> {
    const googleClientId = this.config.get('GOOGLE_CLIENT_ID', { infer: true })?.trim();
    if (!googleClientId) {
      throw new ServiceUnavailableException(
        'Tính năng đăng nhập Google chưa được cấu hình (thiếu GOOGLE_CLIENT_ID)',
      );
    }

    if (!dto.idToken && !dto.code && !dto.accessToken) {
      throw new BadRequestException(
        'Thiếu thông tin xác thực Google (idToken, code hoặc accessToken)',
      );
    }

    const profile = await this.verifyGoogleCredentials(dto, googleClientId);

    let user = await this.usersService.findByGoogleIdOrEmail(
      profile.googleId,
      profile.email,
    );

    if (!user) {
      user = await this.usersService.create({
        email: profile.email,
        passwordHash: null,
        fullName: profile.fullName,
        googleId: profile.googleId,
        authProvider: 'google',
        avatarUrl: profile.avatarUrl,
      });
    } else {
      if (!user.isActive) {
        throw new UnauthorizedException(
          'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên',
        );
      }

      if (!user.googleId || (!user.avatarUrl && profile.avatarUrl)) {
        await this.usersService.linkGoogleAccount(user.id, {
          googleId: profile.googleId,
          avatarUrl: profile.avatarUrl,
          hasLocalPassword: Boolean(user.passwordHash),
          currentAvatarUrl: user.avatarUrl,
        });
      }
    }

    const tokens = await this.issueTokens(user);
    await this.usersService.markLogin(user.id);
    return { user: await this.usersService.findById(user.id), tokens };
  }

  protected createOAuthClient(clientId: string, clientSecret?: string, redirectUri?: string) {
    return new OAuth2Client(clientId, clientSecret, redirectUri);
  }

  private async verifyGoogleCredentials(
    dto: GoogleLoginDto,
    googleClientId: string,
  ): Promise<VerifiedGoogleProfile> {
    let resolvedIdToken = dto.idToken?.trim();

    // 1. Đổi Authorization Code lấy ID Token / Access Token nếu client dùng flow code
    if (!resolvedIdToken && dto.code) {
      const clientSecret = this.config.get('GOOGLE_CLIENT_SECRET', { infer: true })?.trim();
      if (!clientSecret) {
        throw new ServiceUnavailableException(
          'Thiếu GOOGLE_CLIENT_SECRET để xác thực Authorization Code của Google',
        );
      }
      try {
        const oauthClient = this.createOAuthClient(
          googleClientId,
          clientSecret,
          dto.redirectUri || 'postmessage',
        );
        const { tokens } = await oauthClient.getToken(dto.code);
        resolvedIdToken = tokens.id_token ?? undefined;
        if (!resolvedIdToken && tokens.access_token) {
          return this.verifyGoogleAccessToken(tokens.access_token, googleClientId);
        }
      } catch {
        throw new UnauthorizedException('Mã xác thực Google không hợp lệ hoặc đã hết hạn');
      }
    }

    // 2. Xác thực Google ID Token (JWT)
    if (resolvedIdToken) {
      try {
        const oauthClient = this.createOAuthClient(googleClientId);
        const ticket = await oauthClient.verifyIdToken({
          idToken: resolvedIdToken,
          audience: googleClientId,
        });
        const payload = ticket.getPayload();
        if (!payload?.sub || !payload.email || !payload.email_verified) {
          throw new UnauthorizedException('Tài khoản Google chưa xác minh địa chỉ email');
        }
        return {
          googleId: payload.sub,
          email: payload.email.toLowerCase().trim(),
          fullName: payload.name?.trim() || payload.email.split('@')[0],
          avatarUrl: payload.picture ?? null,
        };
      } catch (err) {
        if (err instanceof UnauthorizedException) throw err;
        throw new UnauthorizedException('Token đăng nhập Google không hợp lệ hoặc đã hết hạn');
      }
    }

    // 3. Xác thực OAuth2 Access Token (từ Google Identity Services popup)
    if (dto.accessToken) {
      return this.verifyGoogleAccessToken(dto.accessToken.trim(), googleClientId);
    }

    throw new UnauthorizedException('Không thể xác thực tài khoản Google');
  }

  private async verifyGoogleAccessToken(
    accessToken: string,
    googleClientId: string,
  ): Promise<VerifiedGoogleProfile> {
    try {
      // Kiểm tra token audience với Google tokeninfo để ngăn tấn công confused-deputy
      const tokenInfoRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`,
      );
      if (!tokenInfoRes.ok) {
        throw new UnauthorizedException('Phiên xác thực Google không hợp lệ hoặc đã hết hạn');
      }
      const tokenInfo = (await tokenInfoRes.json()) as {
        aud?: string;
        azp?: string;
        email_verified?: string | boolean;
      };

      if (tokenInfo.aud !== googleClientId && tokenInfo.azp !== googleClientId) {
        throw new UnauthorizedException('Token Google không khớp với ứng dụng hiện tại');
      }

      const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!userInfoRes.ok) {
        throw new UnauthorizedException('Không thể tải thông tin hồ sơ từ Google');
      }

      const profile = (await userInfoRes.json()) as {
        sub?: string;
        email?: string;
        email_verified?: boolean;
        name?: string;
        picture?: string;
      };

      if (!profile.sub || !profile.email || !profile.email_verified) {
        throw new UnauthorizedException('Tài khoản Google chưa xác minh địa chỉ email');
      }

      return {
        googleId: profile.sub,
        email: profile.email.toLowerCase().trim(),
        fullName: profile.name?.trim() || profile.email.split('@')[0],
        avatarUrl: profile.picture ?? null,
      };
    } catch (err) {
      if (err instanceof UnauthorizedException) throw err;
      throw new UnauthorizedException('Không thể xác thực thông tin đăng nhập Google');
    }
  }

  /**
   * Xoay vòng Refresh Token (Token Rotation):
   * Token gửi lên phải giải mã được và khớp với digest SHA-256 lưu trong DB.
   * Cấp lại cặp token mới và hủy token cũ.
   */
  async refresh(refreshToken: string): Promise<AuthTokens> {
    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.config.get('JWT_REFRESH_SECRET', { infer: true }),
      });
    } catch {
      throw new UnauthorizedException('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');
    }

    const user = await this.usersService.findByIdWithSecrets(payload.sub);

    if (!user || !user.isActive || !user.refreshTokenHash) {
      throw new UnauthorizedException('Phiên đăng nhập không tồn tại hoặc đã hết hạn');
    }

    if (!this.refreshTokenMatches(refreshToken, user.refreshTokenHash)) {
      // Phát hiện dùng lại token cũ (nguy cơ token bị lộ) -> Hủy toàn bộ phiên của tài khoản
      await this.usersService.updateRefreshTokenHash(user.id, null);
      throw new UnauthorizedException('Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại để bảo vệ tài khoản');
    }

    return this.issueTokens(user);
  }

  async logout(userId: string): Promise<void> {
    await this.usersService.updateRefreshTokenHash(userId, null);
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<AuthTokens> {
    const user = await this.usersService.findByIdWithSecrets(userId);

    if (!user) {
      throw new UnauthorizedException('Không tìm thấy tài khoản người dùng');
    }

    if (!user.passwordHash) {
      throw new BadRequestException(
        'Tài khoản này đang đăng nhập qua Google và chưa thiết lập mật khẩu nội bộ',
      );
    }

    if (!(await bcrypt.compare(dto.currentPassword, user.passwordHash))) {
      throw new UnauthorizedException('Mật khẩu hiện tại không đúng');
    }

    await this.usersService.updatePassword(
      user.id,
      await this.hashPassword(dto.newPassword),
    );
    return this.issueTokens(user);
  }

  hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, PASSWORD_SALT_ROUNDS);
  }

  /**
   * Lưu refresh token dưới dạng SHA-256 digest thay vì bcrypt:
   * bcrypt chỉ băm 72 bytes đầu tiên và các JWT thường có chung phần header/payload,
   * trong khi JWT có độ ngẫu nhiên cao (entropy) nên digest SHA-256 nhanh và an toàn tuyệt đối.
   */
  private hashRefreshToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private refreshTokenMatches(token: string, storedHash: string): boolean {
    const actual = Buffer.from(this.hashRefreshToken(token));
    const expected = Buffer.from(storedHash);
    return (
      actual.length === expected.length && timingSafeEqual(actual, expected)
    );
  }

  private async issueTokens(
    user: Pick<User, 'id' | 'email' | 'username' | 'role'>,
  ): Promise<AuthTokens> {
    const payload: JwtPayload = {
      sub: user.id,
      ...(user.email ? { email: user.email } : {}),
      ...(user.username ? { username: user.username } : {}),
      role: user.role,
    };

    const accessExpiresIn = this.config.get('JWT_ACCESS_EXPIRES_IN', {
      infer: true,
    });
    const refreshExpiresIn = this.config.get('JWT_REFRESH_EXPIRES_IN', {
      infer: true,
    });

    const accessOptions: JwtSignOptions = {
      secret: this.config.get('JWT_ACCESS_SECRET', { infer: true }),
      expiresIn: accessExpiresIn as unknown as number,
      jwtid: randomUUID(),
    };

    const refreshOptions: JwtSignOptions = {
      secret: this.config.get('JWT_REFRESH_SECRET', { infer: true }),
      expiresIn: refreshExpiresIn as unknown as number,
      jwtid: randomUUID(),
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, accessOptions),
      this.jwtService.signAsync(payload, refreshOptions),
    ]);

    await this.usersService.updateRefreshTokenHash(
      user.id,
      this.hashRefreshToken(refreshToken),
    );

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: accessExpiresIn,
    };
  }
}
