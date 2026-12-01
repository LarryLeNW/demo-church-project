import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AuthService } from './auth.service.js';
import { UsersService } from '../users/users.service.js';
import { Role } from '../common/enums/role.enum.js';
import { User } from '../users/entities/user.entity.js';

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: {
    existsByEmail: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    findByEmailWithSecrets: ReturnType<typeof vi.fn>;
    findByGoogleIdOrEmail: ReturnType<typeof vi.fn>;
    linkGoogleAccount: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    findByIdWithSecrets: ReturnType<typeof vi.fn>;
    updateRefreshTokenHash: ReturnType<typeof vi.fn>;
    markLogin: ReturnType<typeof vi.fn>;
  };
  let jwtService: {
    signAsync: ReturnType<typeof vi.fn>;
    verifyAsync: ReturnType<typeof vi.fn>;
  };
  let configValues: Record<string, string | null>;

  beforeEach(async () => {
    usersService = {
      existsByEmail: vi.fn(),
      create: vi.fn(),
      findByEmailWithSecrets: vi.fn(),
      findByGoogleIdOrEmail: vi.fn(),
      linkGoogleAccount: vi.fn(),
      findById: vi.fn(),
      findByIdWithSecrets: vi.fn(),
      updateRefreshTokenHash: vi.fn(),
      markLogin: vi.fn(),
    };

    jwtService = {
      signAsync: vi.fn().mockResolvedValue('mock-jwt-token'),
      verifyAsync: vi.fn(),
    };

    configValues = {
      JWT_ACCESS_SECRET: 'super_secret_teacher_access_key_12345',
      JWT_REFRESH_SECRET: 'super_secret_teacher_refresh_key_67890',
      JWT_ACCESS_EXPIRES_IN: '15m',
      JWT_REFRESH_EXPIRES_IN: '7d',
      GOOGLE_CLIENT_ID: 'google-client-id-123.apps.googleusercontent.com',
      GOOGLE_CLIENT_SECRET: 'google-client-secret-xyz',
    };

    const configService = {
      get: vi.fn((key: string) => configValues[key] ?? null),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
  });

  describe('register', () => {
    it('creates a new student and issues tokens', async () => {
      usersService.existsByEmail.mockResolvedValue(false);
      const mockUser: Partial<User> = {
        id: 'user-uuid-1',
        email: 'test@example.com',
        fullName: 'Test Student',
        role: Role.Member,
        isActive: true,
      };
      usersService.create.mockResolvedValue(mockUser);

      const result = await authService.register({
        email: 'test@example.com',
        fullName: 'Test Student',
        password: 'Password@123',
      });

      expect(result.user).toEqual(mockUser);
      expect(result.tokens.accessToken).toBe('mock-jwt-token');
      expect(result.tokens.refreshToken).toBe('mock-jwt-token');
      expect(usersService.markLogin).toHaveBeenCalledWith('user-uuid-1');
    });

    it('throws ConflictException if email exists', async () => {
      usersService.existsByEmail.mockResolvedValue(true);

      await expect(
        authService.register({
          email: 'existing@example.com',
          fullName: 'Test Student',
          password: 'Password@123',
        }),
      ).rejects.toThrow('Email này đã được đăng ký');
    });
  });

  describe('login', () => {
    it('rejects password login when account is Google-only (passwordHash is null)', async () => {
      usersService.findByEmailWithSecrets.mockResolvedValue({
        id: 'google-only-1',
        email: 'google@example.com',
        passwordHash: null,
        isActive: true,
      });

      await expect(
        authService.login({
          email: 'google@example.com',
          password: 'AnyPassword@123',
        }),
      ).rejects.toThrow('Tài khoản này được liên kết với Google');
    });
  });

  describe('googleLogin', () => {
    it('returns Google config status cleanly', () => {
      expect(authService.getGoogleAuthConfig()).toEqual({
        enabled: true,
        clientId: 'google-client-id-123.apps.googleusercontent.com',
      });

      configValues.GOOGLE_CLIENT_ID = null;
      expect(authService.getGoogleAuthConfig()).toEqual({
        enabled: false,
        clientId: null,
      });
    });

    it('throws ServiceUnavailableException when GOOGLE_CLIENT_ID is missing', async () => {
      configValues.GOOGLE_CLIENT_ID = null;

      await expect(
        authService.googleLogin({ idToken: 'fake-id-token' }),
      ).rejects.toThrow('GOOGLE_CLIENT_ID');
    });

    it('throws BadRequestException when no Google credential is supplied', async () => {
      await expect(authService.googleLogin({})).rejects.toThrow(
        'Thiếu thông tin xác thực Google',
      );
    });

    it('creates a new user and issues tokens on first verified Google idToken login', async () => {
      const verifyIdTokenMock = vi.fn().mockResolvedValue({
        getPayload: () => ({
          sub: 'google-sub-999',
          email: 'Grace@Example.com',
          email_verified: true,
          name: 'Grace Nguyen',
          picture: 'https://lh3.googleusercontent.com/avatar.jpg',
        }),
      });
      vi.spyOn(
        authService as unknown as { createOAuthClient: () => unknown },
        'createOAuthClient',
      ).mockReturnValue({ verifyIdToken: verifyIdTokenMock });

      const createdUser: Partial<User> = {
        id: 'user-google-1',
        email: 'grace@example.com',
        fullName: 'Grace Nguyen',
        googleId: 'google-sub-999',
        authProvider: 'google',
        avatarUrl: 'https://lh3.googleusercontent.com/avatar.jpg',
        role: Role.Member,
        isActive: true,
      };
      usersService.findByGoogleIdOrEmail.mockResolvedValue(null);
      usersService.create.mockResolvedValue(createdUser);
      usersService.findById.mockResolvedValue(createdUser);

      const result = await authService.googleLogin({ idToken: 'valid-id-token' });

      expect(usersService.create).toHaveBeenCalledWith({
        email: 'grace@example.com',
        passwordHash: null,
        fullName: 'Grace Nguyen',
        googleId: 'google-sub-999',
        authProvider: 'google',
        avatarUrl: 'https://lh3.googleusercontent.com/avatar.jpg',
      });
      expect(result.user).toEqual(createdUser);
      expect(result.tokens.accessToken).toBe('mock-jwt-token');
      expect(usersService.markLogin).toHaveBeenCalledWith('user-google-1');
    });

    it('links an existing local account when verified Google email matches', async () => {
      const verifyIdTokenMock = vi.fn().mockResolvedValue({
        getPayload: () => ({
          sub: 'google-sub-777',
          email: 'member@example.com',
          email_verified: true,
          name: 'Member User',
          picture: 'https://lh3.googleusercontent.com/member.jpg',
        }),
      });
      vi.spyOn(
        authService as unknown as { createOAuthClient: () => unknown },
        'createOAuthClient',
      ).mockReturnValue({ verifyIdToken: verifyIdTokenMock });

      const existingUser: Partial<User> = {
        id: 'user-local-1',
        email: 'member@example.com',
        passwordHash: 'bcrypt-hash',
        googleId: null,
        avatarUrl: null,
        role: Role.Member,
        isActive: true,
      };
      usersService.findByGoogleIdOrEmail.mockResolvedValue(existingUser);
      usersService.findById.mockResolvedValue({
        ...existingUser,
        googleId: 'google-sub-777',
        authProvider: 'hybrid',
      });

      await authService.googleLogin({ idToken: 'valid-id-token' });

      expect(usersService.linkGoogleAccount).toHaveBeenCalledWith('user-local-1', {
        googleId: 'google-sub-777',
        avatarUrl: 'https://lh3.googleusercontent.com/member.jpg',
        hasLocalPassword: true,
        currentAvatarUrl: null,
      });
      expect(usersService.markLogin).toHaveBeenCalledWith('user-local-1');
    });

    it('rejects Google login when email_verified is false', async () => {
      const verifyIdTokenMock = vi.fn().mockResolvedValue({
        getPayload: () => ({
          sub: 'google-sub-unverified',
          email: 'unverified@example.com',
          email_verified: false,
        }),
      });
      vi.spyOn(
        authService as unknown as { createOAuthClient: () => unknown },
        'createOAuthClient',
      ).mockReturnValue({ verifyIdToken: verifyIdTokenMock });

      await expect(
        authService.googleLogin({ idToken: 'unverified-id-token' }),
      ).rejects.toThrow('Tài khoản Google chưa xác minh địa chỉ email');
    });

    it('rejects Google login when existing account is deactivated', async () => {
      const verifyIdTokenMock = vi.fn().mockResolvedValue({
        getPayload: () => ({
          sub: 'google-sub-disabled',
          email: 'locked@example.com',
          email_verified: true,
        }),
      });
      vi.spyOn(
        authService as unknown as { createOAuthClient: () => unknown },
        'createOAuthClient',
      ).mockReturnValue({ verifyIdToken: verifyIdTokenMock });

      usersService.findByGoogleIdOrEmail.mockResolvedValue({
        id: 'locked-1',
        email: 'locked@example.com',
        isActive: false,
      });

      await expect(
        authService.googleLogin({ idToken: 'valid-id-token' }),
      ).rejects.toThrow('Tài khoản của bạn đã bị khóa');
    });
  });
});
