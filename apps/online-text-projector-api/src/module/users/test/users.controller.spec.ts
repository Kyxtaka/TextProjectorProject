import { Test, TestingModule } from '@nestjs/testing';
import { UserService } from '../user.service';
import { UsersController } from '../users.controller';

describe('UsersController', () => {
  let controller: UsersController;
  let userService: {
    findAllUsers: jest.Mock;
    modelToDto: jest.Mock;
  };

  beforeEach(async () => {
    userService = {
      findAllUsers: jest.fn(),
      modelToDto: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UserService, useValue: userService }],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('converts each result to a public user DTO', async () => {
    const model = { uuid: 'member-uuid' };
    const dto = { uuid: 'member-uuid', username: 'member' };
    userService.findAllUsers.mockResolvedValue([model]);
    userService.modelToDto.mockReturnValue(dto);

    await expect(controller.getAllUsers()).resolves.toEqual([dto]);
    expect(userService.findAllUsers).toHaveBeenCalledWith(undefined);
    expect(userService.modelToDto).toHaveBeenCalledWith(model);
  });
});
