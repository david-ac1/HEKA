import 'reflect-metadata';
import { jest } from '@jest/globals';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  Hackathon,
  HackathonParticipant,
  Prisma,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../lib/database/prisma.service';
import { CreateHackathonDto } from './dto/create-hackathon.dto';
import { ListHackathonsQueryDto } from './dto/list-hackathons-query.dto';
import { UpdateHackathonDto } from './dto/update-hackathon.dto';
import { HackathonService } from './hackathon.service';

describe('HackathonService', () => {
  let service: HackathonService;
  let prisma: {
    $transaction: jest.Mock;
    hackathon: {
      count: jest.Mock;
      create: jest.Mock;
      delete: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
    hackathonParticipant: {
      create: jest.Mock;
    };
  };
  let transaction: {
    hackathon: {
      count: jest.Mock;
      findMany: jest.Mock;
    };
  };

  const record: Hackathon = {
    id: 8,
    name: 'Spring Hackathon',
    description: 'Build something useful',
    startDate: new Date('2030-05-01T10:00:00.000Z'),
    endDate: new Date('2030-05-02T10:00:00.000Z'),
    isActive: true,
    authorId: 5,
    createdAt: new Date('2029-01-01T00:00:00.000Z'),
    updatedAt: new Date('2029-01-01T00:00:00.000Z'),
  };
  const participant: HackathonParticipant = {
    id: 21,
    userId: 12,
    hackathonId: 8,
    createdAt: new Date('2029-01-01T00:00:00.000Z'),
  };

  beforeEach(async () => {
    transaction = {
      hackathon: {
        count: jest.fn(),
        findMany: jest.fn(),
      },
    };
    prisma = {
      $transaction: jest.fn(),
      hackathon: {
        count: jest.fn(),
        create: jest.fn(),
        delete: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      hackathonParticipant: {
        create: jest.fn(),
      },
    };
    prisma.$transaction.mockImplementation(
      async (callback: (client: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HackathonService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<HackathonService>(HackathonService);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('lists in stable order from a repeatable read snapshot', async () => {
    transaction.hackathon.count.mockResolvedValue(25);
    transaction.hackathon.findMany.mockResolvedValue([record]);

    const result = await service.findAll(
      Object.assign(new ListHackathonsQueryDto(), { page: 2, limit: 10 }),
    );
    const { startDate, endDate, ...fields } = record;

    expect(result).toEqual({
      items: [
        {
          ...fields,
          startsAt: startDate,
          endsAt: endDate,
        },
      ],
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
    });
    expect(transaction.hackathon.findMany).toHaveBeenCalledWith({
      skip: 10,
      take: 10,
      orderBy: [{ startDate: 'asc' }, { id: 'asc' }],
    });
    expect(prisma.$transaction.mock.calls[0][1]).toEqual({
      isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
    });
  });

  it('uses the session author and maps API date names on create', async () => {
    prisma.hackathon.create.mockResolvedValue(record);
    const startsAt = new Date('2030-05-01T10:00:00.000Z');
    const endsAt = new Date('2030-05-02T10:00:00.000Z');
    const dto = Object.assign(new CreateHackathonDto(), {
      name: 'Spring Hackathon',
      description: undefined,
      startsAt,
      endsAt,
      isActive: undefined,
    });

    await service.create(dto, 12);

    expect(prisma.hackathon.create).toHaveBeenCalledWith({
      data: {
        name: dto.name,
        description: null,
        startDate: startsAt,
        endDate: endsAt,
        isActive: true,
        authorId: 12,
      },
    });
  });

  it('returns empty items for an empty collection', async () => {
    transaction.hackathon.count.mockResolvedValue(0);

    await expect(
      service.findAll(new ListHackathonsQueryDto()),
    ).resolves.toEqual({
      items: [],
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
    });
    expect(transaction.hackathon.findMany).not.toHaveBeenCalled();
  });

  it('rejects a partial update that would reverse the date range', async () => {
    prisma.hackathon.findUnique.mockResolvedValue(record);
    const dto = Object.assign(new UpdateHackathonDto(), {
      endsAt: new Date('2030-04-30T10:00:00.000Z'),
    });

    await expect(service.update(record.id, dto)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.hackathon.update).not.toHaveBeenCalled();
  });

  it('updates only supplied fields and allows clearing the description', async () => {
    prisma.hackathon.findUnique.mockResolvedValue(record);
    prisma.hackathon.update.mockResolvedValue({ ...record, description: null });
    const dto = Object.assign(new UpdateHackathonDto(), { description: null });

    const result = await service.update(record.id, dto);

    expect(prisma.hackathon.update).toHaveBeenCalledWith({
      where: { id: record.id },
      data: { description: null },
    });
    expect(result).toMatchObject({
      description: null,
      startsAt: record.startDate,
      endsAt: record.endDate,
    });
    expect(result).not.toHaveProperty('startDate');
    expect(result).not.toHaveProperty('endDate');
  });

  it('returns a conflict for a concurrent database date constraint failure', async () => {
    prisma.hackathon.findUnique.mockResolvedValue(record);
    prisma.hackathon.update.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Check constraint', {
        code: 'P2004',
        clientVersion: 'test',
      }),
    );
    const dto = Object.assign(new UpdateHackathonDto(), {
      name: 'Updated name',
    });

    await expect(service.update(record.id, dto)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('returns a conflict when participant rows block deletion', async () => {
    prisma.hackathon.delete.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Foreign key constraint', {
        code: 'P2003',
        clientVersion: 'test',
      }),
    );

    await expect(service.remove(record.id)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('creates a participant using the authenticated user and route IDs', async () => {
    const endDate = new Date('2099-05-02T10:00:00.000Z');
    prisma.hackathon.findUnique.mockResolvedValue({
      isActive: true,
      endDate,
    });
    prisma.hackathonParticipant.create.mockResolvedValue(participant);

    await expect(service.join(8, 12)).resolves.toBe(participant);

    expect(prisma.hackathon.findUnique).toHaveBeenCalledWith({
      where: { id: 8 },
      select: { isActive: true, endDate: true },
    });
    expect(prisma.hackathonParticipant.create).toHaveBeenCalledWith({
      data: { userId: 12, hackathonId: 8 },
    });
  });

  it.each([
    {
      state: 'inactive',
      isActive: false,
      endDate: new Date('2099-05-02T10:00:00.000Z'),
    },
    {
      state: 'ended',
      isActive: true,
      endDate: new Date('2029-05-02T10:00:00.000Z'),
    },
  ])('rejects joining an $state Hackathon', async ({ isActive, endDate }) => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2030-05-02T10:00:00.000Z'));
    prisma.hackathon.findUnique.mockResolvedValue({ isActive, endDate });

    await expect(service.join(8, 12)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.hackathonParticipant.create).not.toHaveBeenCalled();
  });

  it('allows joining when the end date is exactly the current time', async () => {
    const now = new Date('2030-05-02T10:00:00.000Z');
    jest.useFakeTimers();
    jest.setSystemTime(now);
    prisma.hackathon.findUnique.mockResolvedValue({
      isActive: true,
      endDate: now,
    });
    prisma.hackathonParticipant.create.mockResolvedValue(participant);

    await expect(service.join(8, 12)).resolves.toBe(participant);
  });

  it('returns not found when the Hackathon does not exist', async () => {
    prisma.hackathon.findUnique.mockResolvedValue(null);

    await expect(service.join(8, 12)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.hackathonParticipant.create).not.toHaveBeenCalled();
  });

  it('returns one participant and a bad request for concurrent duplicate joins', async () => {
    prisma.hackathon.findUnique.mockResolvedValue({
      isActive: true,
      endDate: new Date('2099-05-02T10:00:00.000Z'),
    });
    prisma.hackathonParticipant.create
      .mockResolvedValueOnce(participant)
      .mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: 'test',
      }),
      );

    const outcomes = await Promise.allSettled([
      service.join(8, 12),
      service.join(8, 12),
    ]);

    expect(
      outcomes.filter((outcome) => outcome.status === 'fulfilled'),
    ).toHaveLength(1);
    const failures = outcomes.filter(
      (outcome) => outcome.status === 'rejected',
    );
    expect(failures).toHaveLength(1);
    if (failures[0].status === 'rejected') {
      expect(failures[0].reason).toBeInstanceOf(BadRequestException);
    }
  });

  it('rethrows unexpected participant creation errors', async () => {
    const error = new Error('Database unavailable');
    prisma.hackathon.findUnique.mockResolvedValue({
      isActive: true,
      endDate: new Date('2099-05-02T10:00:00.000Z'),
    });
    prisma.hackathonParticipant.create.mockRejectedValue(error);

    await expect(service.join(8, 12)).rejects.toBe(error);
  });
});
