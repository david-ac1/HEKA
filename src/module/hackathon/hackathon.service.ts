import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Hackathon,
  HackathonParticipant,
  Prisma,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../lib/database/prisma.service';
import { CreateHackathonDto } from './dto/create-hackathon.dto';
import { ListHackathonsQueryDto } from './dto/list-hackathons-query.dto';
import { UpdateHackathonDto } from './dto/update-hackathon.dto';

type HackathonResponse = Omit<Hackathon, 'startDate' | 'endDate'> & {
  startsAt: Date;
  endsAt: Date;
};

@Injectable()
export class HackathonService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ListHackathonsQueryDto) {
    return this.prisma.$transaction(
      async (transaction) => {
        const total = await transaction.hackathon.count();
        const offset = (query.page - 1) * query.limit;
        const records =
          Number.isSafeInteger(offset) && offset < total
            ? await transaction.hackathon.findMany({
                skip: offset,
                take: query.limit,
                orderBy: [{ startDate: 'asc' }, { id: 'asc' }],
              })
            : [];

        return {
          items: records.map((record) => this.toResponse(record)),
          page: query.page,
          limit: query.limit,
          total,
          totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }

  async findOne(id: number): Promise<HackathonResponse> {
    const record = await this.prisma.hackathon.findUnique({ where: { id } });
    if (!record) {
      throw new NotFoundException('Hackathon not found');
    }

    return this.toResponse(record);
  }

  async create(
    dto: CreateHackathonDto,
    authorId: number,
  ): Promise<HackathonResponse> {
    this.validateDateRange(dto.startsAt, dto.endsAt);

    const record = await this.prisma.hackathon.create({
      data: {
        name: dto.name,
        description: dto.description ?? null,
        startDate: dto.startsAt,
        endDate: dto.endsAt,
        isActive: dto.isActive ?? true,
        authorId,
      },
    });

    return this.toResponse(record);
  }

  async update(
    id: number,
    dto: UpdateHackathonDto,
  ): Promise<HackathonResponse> {
    if (!Object.values(dto).some((value) => value !== undefined)) {
      throw new BadRequestException([
        { property: 'body', message: 'At least one field must be provided' },
      ]);
    }

    const existing = await this.prisma.hackathon.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Hackathon not found');
    }

    const startsAt = dto.startsAt ?? existing.startDate;
    const endsAt = dto.endsAt ?? existing.endDate;
    this.validateDateRange(startsAt, endsAt);

    const data: Prisma.HackathonUncheckedUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.startsAt !== undefined) data.startDate = dto.startsAt;
    if (dto.endsAt !== undefined) data.endDate = dto.endsAt;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;

    try {
      const record = await this.prisma.hackathon.update({
        where: { id },
        data,
      });
      return this.toResponse(record);
    } catch (error) {
      this.throwUpdateError(error);
    }
  }

  async remove(id: number): Promise<{ id: number }> {
    try {
      const record = await this.prisma.hackathon.delete({ where: { id } });
      return { id: record.id };
    } catch (error) {
      this.throwDeleteError(error);
    }
  }

  async join(
    hackathonId: number,
    userId: number,
  ): Promise<HackathonParticipant> {
    const hackathon = await this.prisma.hackathon.findUnique({
      where: { id: hackathonId },
      select: { isActive: true, endDate: true },
    });
    if (!hackathon) {
      throw new NotFoundException('Hackathon not found');
    }
    if (!hackathon.isActive) {
      throw new BadRequestException('Hackathon is not active');
    }
    if (hackathon.endDate.getTime() < Date.now()) {
      throw new BadRequestException('Hackathon has ended');
    }

    try {
      return await this.prisma.hackathonParticipant.create({
        data: { userId, hackathonId },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new BadRequestException('Already joined this Hackathon');
      }

      throw error;
    }
  }

  private validateDateRange(startsAt: Date, endsAt: Date): void {
    if (endsAt.getTime() <= startsAt.getTime()) {
      throw new BadRequestException([
        { property: 'endsAt', message: 'endsAt must be later than startsAt' },
      ]);
    }
  }

  private toResponse(record: Hackathon): HackathonResponse {
    const { startDate, endDate, ...fields } = record;
    return { ...fields, startsAt: startDate, endsAt: endDate };
  }

  private throwUpdateError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        throw new NotFoundException('Hackathon not found');
      }
      if (error.code === 'P2004') {
        throw new ConflictException(
          'Hackathon dates conflict with another update',
        );
      }
    }

    throw error;
  }

  private throwDeleteError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        throw new NotFoundException('Hackathon not found');
      }
      if (error.code === 'P2003' || error.code === 'P2014') {
        throw new ConflictException(
          'Hackathon cannot be deleted while participants are registered',
        );
      }
    }

    throw error;
  }
}
