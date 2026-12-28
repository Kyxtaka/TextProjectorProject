import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ROLES } from '../../../common/constants/roles.constant';
import { UsersEntity } from '../users.entity';
import { UserService } from '../user.service';

describe('UserService', () => {
  let service: UserService;
  let userRepository: jest.Mocked<Pick<Repository<UsersEntity>, 'find' | 'findOneBy' | 'save' | 'delete'>>;

  const userEntity = (): UsersEntity => ({
    id: 1,
    uuid: 'user-uuid',
    username: 'member',
    password: 'hashed-password',
    email: 'member@example.test',
    permission: ROLES.MEMBER,
    createdAt: new Date('2024-01-01T00:00:00.000Z'),
    updatedAt: new Date('2024-01-01T00:00:00.000Z'),
  });

  beforeEach(async () => {
    userRepository = {
      find: jest.fn(),
      findOneBy: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: getRepositoryToken(UsersEntity), useValue: userRepository },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it('maps a found entity to a user model', async () => {
    const entity = userEntity();
    userRepository.findOneBy.mockResolvedValue(entity);

    const user = await service.findUserByEmail(entity.email);

    expect(user).toMatchObject({
      id: entity.id,
      uuid: entity.uuid,
      username: entity.username,
      email: entity.email,
      permission: ROLES.MEMBER,
    });
    expect(userRepository.findOneBy).toHaveBeenCalledWith({ email: entity.email });
  });

  it('throws NotFoundException when an email does not exist', async () => {
    userRepository.findOneBy.mockResolvedValue(null);

    await expect(service.findUserByEmail('missing@example.test')).rejects.toThrow(
      'User with email missing@example.test not found',
    );
  });

  it('rejects an email already assigned to another user', async () => {
    const current = userEntity();
    const another = { ...userEntity(), uuid: 'another-uuid' };
    userRepository.findOneBy
      .mockResolvedValueOnce(current)
      .mockResolvedValueOnce(another);

    await expect(
      service.updateUser(current.uuid, { email: another.email }),
    ).rejects.toThrow(`Email ${another.email} is already taken`);
    expect(userRepository.save).not.toHaveBeenCalled();
  });
});
