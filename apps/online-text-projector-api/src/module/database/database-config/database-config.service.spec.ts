import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { DatabaseConfigService } from './database-config.service';
import { UsersEntity } from '../../users/users.entity';
import { JwtIssuedEntity } from '../../jwt/entity/jwt-issued.entity';

describe('DatabaseConfigService', () => {
  let service: DatabaseConfigService;

  beforeEach(async () => {
    const settings: Record<string, unknown> = {
      'database.type': 'mysql',
      'database.host': '127.0.0.1',
      'database.port': 3307,
      'database.username': 'test-user',
      'database.password': 'test-password',
      'database.database': 'api_test',
      'database.synchronize': false,
      'database.logging': false,
      'mongodb.uri': 'mongodb://127.0.0.1/api_test',
    };
    const configService = {
      get: jest.fn((key: string) => settings[key]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DatabaseConfigService,
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get<DatabaseConfigService>(DatabaseConfigService);
  });

  it('builds TypeORM options for the SQL entities without enabling schema sync', () => {
    expect(service.createTypeOrmOptions()).toMatchObject({
      type: 'mysql',
      host: '127.0.0.1',
      port: 3307,
      username: 'test-user',
      password: 'test-password',
      database: 'api_test',
      entities: [UsersEntity, JwtIssuedEntity],
      synchronize: false,
      logging: false,
      name: 'default',
    });
  });

  it('uses a requested connection name', () => {
    expect(service.createTypeOrmOptions('audit')).toMatchObject({ name: 'audit' });
  });

  it('builds Mongo options from the configured URI', () => {
    expect(service.createMongooseOptions()).toEqual({
      uri: 'mongodb://127.0.0.1/api_test',
    });
  });
});
