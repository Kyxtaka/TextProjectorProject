import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from '../auth.service';
import { AuthController } from '../auth.controller';
import { UserService } from '../../users/user.service';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: {
    createJwtPayload: jest.Mock;
    createRefreshJwtPayload: jest.Mock;
    login: jest.Mock;
    verifyRefreshToken: jest.Mock;
  };

  beforeEach(async () => {
    authService = {
      createJwtPayload: jest.fn(),
      createRefreshJwtPayload: jest.fn(),
      login: jest.fn(),
      verifyRefreshToken: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: UserService, useValue: {} },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('creates access and refresh tokens for the authenticated user', async () => {
    const user = { uuid: 'member-uuid' };
    const accessPayload = { jwt_type: 'ACCESS' };
    const refreshPayload = { jwt_type: 'REFRESH' };
    const tokens = { access_token: 'access', refresh_token: 'refresh' };
    authService.createJwtPayload.mockReturnValue(accessPayload);
    authService.createRefreshJwtPayload.mockReturnValue(refreshPayload);
    authService.login.mockResolvedValue(tokens);
    jest.spyOn(console, 'log').mockImplementation(() => undefined);

    await expect(controller.login({ user })).resolves.toEqual(tokens);
    expect(authService.login).toHaveBeenCalledWith(user, accessPayload, refreshPayload);
  });

  it('requires a refresh token before attempting token verification', async () => {
    await expect(controller.refreshAccessToken({ body: {} })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(authService.verifyRefreshToken).not.toHaveBeenCalled();
  });
});
