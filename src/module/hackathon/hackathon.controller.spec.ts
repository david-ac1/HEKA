import 'reflect-metadata';
import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { AuthGuard } from '@thallesp/nestjs-better-auth';
import { HTTP_CODE_METADATA } from '@nestjs/common/constants';
import { RESPONSE_MESSAGE } from '../../common/decorators/response-message.decorator';
import { CreateHackathonDto } from './dto/create-hackathon.dto';
import { HackathonService } from './hackathon.service';
import { HackathonController } from './hackathon.controller';

describe('HackathonController', () => {
  let controller: HackathonController;
  const service = {
    create: jest.fn(),
    join: jest.fn(),
  };

  beforeEach(async () => {
    const builder = Test.createTestingModule({
      controllers: [HackathonController],
      providers: [{ provide: HackathonService, useValue: service }],
    });
    builder.overrideGuard(AuthGuard).useValue({ canActivate: () => true });
    const module: TestingModule = await builder.compile();

    controller = module.get<HackathonController>(HackathonController);
    jest.clearAllMocks();
  });

  it('requires authentication for every route and admin roles for writes', async () => {
    expect(Reflect.getMetadata('__guards__', HackathonController)).toContain(
      AuthGuard,
    );
    for (const method of ['create', 'update', 'remove'] as const) {
      expect(
        Reflect.getMetadata('ROLES', HackathonController.prototype[method]),
      ).toEqual(['ADMIN']);
    }
    expect(
      Reflect.getMetadata('ROLES', HackathonController.prototype.join),
    ).toEqual(['PARTICIPANT']);
    expect(
      Reflect.getMetadata('ROLES', HackathonController.prototype.findAll),
    ).toBeUndefined();
    expect(
      Reflect.getMetadata(
        RESPONSE_MESSAGE,
        HackathonController.prototype.update,
      ),
    ).toBe('Hackathon updated successfully');
    expect(
      Reflect.getMetadata(
        RESPONSE_MESSAGE,
        HackathonController.prototype.remove,
      ),
    ).toBe('Hackathon deleted successfully');
    expect(
      Reflect.getMetadata(
        RESPONSE_MESSAGE,
        HackathonController.prototype.join,
      ),
    ).toBe('Hackathon joined successfully');
    expect(
      Reflect.getMetadata(
        HTTP_CODE_METADATA,
        HackathonController.prototype.join,
      ),
    ).toBe(201);
  });

  it('uses the session user as the author and sets the write message', async () => {
    const dto = Object.assign(new CreateHackathonDto(), {
      name: 'Spring Hackathon',
      startsAt: new Date('2030-05-01T10:00:00.000Z'),
      endsAt: new Date('2030-05-02T10:00:00.000Z'),
    });
    const session = { user: { id: '42' } };
    await controller.create(dto, session, {});

    expect(service.create).toHaveBeenCalledWith(dto, 42);
    expect(
      Reflect.getMetadata(
        RESPONSE_MESSAGE,
        HackathonController.prototype.create,
      ),
    ).toBe('Hackathon created successfully');
  });

  it('passes the route ID and session user ID to the join service', async () => {
    await controller.join(8, { user: { id: '42' } }, undefined, {});

    expect(service.join).toHaveBeenCalledWith(8, 42);
  });
});
