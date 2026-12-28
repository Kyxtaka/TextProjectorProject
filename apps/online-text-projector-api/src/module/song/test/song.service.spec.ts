import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Song } from '../song.schemas';
import { SongService } from '../song.service';

describe('SongService', () => {
  let service: SongService;
  let songModel: {
    create: jest.Mock;
    find: jest.Mock;
    findById: jest.Mock;
    findByIdAndDelete: jest.Mock;
  };

  beforeEach(async () => {
    songModel = {
      create: jest.fn(),
      find: jest.fn(),
      findById: jest.fn(),
      findByIdAndDelete: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SongService,
        { provide: getModelToken(Song.name), useValue: songModel },
      ],
    }).compile();

    service = module.get<SongService>(SongService);
  });

  it('creates a song with an empty content list by default', async () => {
    const createdSong = { title: 'Test song', content: [] };
    songModel.create.mockResolvedValue(createdSong);

    await expect(service.createSong({ title: 'Test song' })).resolves.toBe(createdSong);
    expect(songModel.create).toHaveBeenCalledWith({
      title: 'Test song',
      artist: undefined,
      album: undefined,
      year: undefined,
      content: [],
    });
  });

  it('rejects a negative year without writing to MongoDB', async () => {
    await expect(
      service.createSong({ title: 'Test song', year: -1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(songModel.create).not.toHaveBeenCalled();
  });

  it('throws NotFoundException when updating a missing song', async () => {
    songModel.findById.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    await expect(service.updateSong('missing-id', { title: 'Updated' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
