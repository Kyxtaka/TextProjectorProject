import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config/dist/config.service';
import { JWT_TYPE } from '../../../common/constants/jwt-type.constant';
import { ROLES } from '../../../common/constants/roles.constant';
import { JwtAuthService } from '../../jwt/service/jwt-auth.service';
import { JwtRevokedService } from '../../jwt/service/jwt-revoked.service';
import { UserModel } from '../../users/user.model';
import { UserService } from '../../users/user.service';
import { AuthService } from '../auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let userService: { findUserByEmail: jest.Mock };
  let jwtAuthService: { insertJwtIssued: jest.Mock };
  let jwtRevokedService: { isRevokedByJti: jest.Mock };
  let configService: { get: jest.Mock };
  const user = new UserModel(
    7,
    'member-uuid',
    'member',
    'member@example.test',
    'hashed-password',
    ROLES.MEMBER,
    new Date('2024-01-01T00:00:00.000Z'),
    new Date('2024-01-01T00:00:00.000Z'),
  );

  beforeEach(async () => {
    userService = { findUserByEmail: jest.fn() };
    jwtAuthService = { insertJwtIssued: jest.fn() };
    jwtRevokedService = { isRevokedByJti: jest.fn() };
    configService = {
      get: jest.fn((key: string) => ({
        JWT_ACCESS_EXPIRES_IN: 3600,
        JWT_REFRESH_EXPIRES_IN: 604800,
      })[key]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: JwtAuthService, useValue: jwtAuthService },
        { provide: JwtRevokedService, useValue: jwtRevokedService },
        { provide: UserService, useValue: userService },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('accepts valid credentials', async () => {
    const password = 'correct-password';
    const userWithHash = new UserModel(
      user.id,
      user.uuid,
      user.username,
      user.email,
      await bcrypt.hash(password, 4),
      user.permission,
      user.createdAt,
      user.updatedAt,
    );
    userService.findUserByEmail.mockResolvedValue(userWithHash);
    jest.spyOn(console, 'log').mockImplementation(() => undefined);

    await expect(
      service.validateUserCredentials(user.email, password),
    ).resolves.toBe(userWithHash);
  });

  it('rejects an unknown email with a generic unauthorized error', async () => {
    userService.findUserByEmail.mockRejectedValue(new NotFoundException());

    await expect(
      service.validateUserCredentials('missing@example.test', 'password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('marks refresh payloads with the refresh token type', () => {
    expect(service.createRefreshJwtPayload(user)).toMatchObject({
      email: user.email,
      sub: user.uuid,
      role: ROLES.MEMBER,
      jwt_type: JWT_TYPE.REFRESH,
    });
  });

  it('sets issued access-token expiry from configuration', async () => {
    jwtAuthService.insertJwtIssued.mockResolvedValue({});

    await service.insertJwtIssued('token-jti', user.id, JWT_TYPE.ACCESS);

    const [, , issuedAt, expiresAt, type] = jwtAuthService.insertJwtIssued.mock.calls[0];
    expect(type).toBe(JWT_TYPE.ACCESS);
    expect(expiresAt.getTime() - issuedAt.getTime()).toBe(60 * 60 * 1000);
  });
});
