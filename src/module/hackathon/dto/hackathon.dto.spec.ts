import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateHackathonDto } from './create-hackathon.dto';
import { ListHackathonsQueryDto } from './list-hackathons-query.dto';
import { UpdateHackathonDto } from './update-hackathon.dto';
import { HackathonValidationPipe } from '../pipes/hackathon-validation.pipe';
import { PositiveSafeIntegerPipe } from '../pipes/positive-safe-integer.pipe';
import { RejectUnexpectedFieldsPipe } from '../pipes/reject-unexpected-fields.pipe';

describe('Hackathon request DTOs', () => {
  it('transforms RFC 3339 date strings and accepts only future dates', async () => {
    const startsAt = new Date(Date.now() + 60_000);
    const endsAt = new Date(Date.now() + 120_000);
    const dto = plainToInstance(CreateHackathonDto, {
      name: 'Spring Hackathon',
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
    });

    expect(dto.startsAt).toBeInstanceOf(Date);
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it.each(['2030-05-01T10:00:00', '2030-02-30T10:00:00Z', 'not-a-date'])(
    'rejects invalid date time input %s',
    async (startsAt) => {
      const dto = plainToInstance(CreateHackathonDto, {
        name: 'Spring Hackathon',
        startsAt,
        endsAt: '2030-05-02T10:00:00Z',
      });

      const errors = await validate(dto);
      expect(errors.map((error) => error.property)).toContain('startsAt');
    },
  );

  it('rejects null active state while allowing a null description', async () => {
    const dto = plainToInstance(CreateHackathonDto, {
      name: 'Spring Hackathon',
      description: null,
      startsAt: new Date(Date.now() + 60_000).toISOString(),
      endsAt: new Date(Date.now() + 120_000).toISOString(),
      isActive: null,
    });

    const errors = await validate(dto);
    expect(errors.map((error) => error.property)).toEqual(['isActive']);
  });

  it('accepts digit only page values and enforces the list limit', async () => {
    const defaults = plainToInstance(ListHackathonsQueryDto, {});
    const valid = plainToInstance(ListHackathonsQueryDto, {
      page: '2',
      limit: '100',
    });
    const invalid = plainToInstance(ListHackathonsQueryDto, {
      page: '1e2',
      limit: '101',
    });

    expect(defaults).toMatchObject({ page: 1, limit: 20 });
    await expect(validate(defaults)).resolves.toHaveLength(0);
    expect(valid).toMatchObject({ page: 2, limit: 100 });
    await expect(validate(valid)).resolves.toHaveLength(0);
    expect((await validate(invalid)).map((error) => error.property)).toEqual([
      'page',
      'limit',
    ]);
  });

  it('allows clearing only the optional update description with null', async () => {
    const dto = plainToInstance(UpdateHackathonDto, { description: null });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rejects unknown body fields with the API validation error shape', async () => {
    const pipe = new HackathonValidationPipe();

    await expect(
      pipe.transform(
        {
          name: 'Spring Hackathon',
          startsAt: '2030-05-01T10:00:00Z',
          endsAt: '2030-05-02T10:00:00Z',
          authorId: 99,
        },
        { type: 'body', metatype: CreateHackathonDto, data: '' },
      ),
    ).rejects.toMatchObject({
      response: {
        message: [
          {
            property: 'authorId',
            message: 'property authorId should not exist',
          },
        ],
      },
    });
  });

  it('rejects unexpected fields on routes without a query DTO', () => {
    const pipe = new RejectUnexpectedFieldsPipe();

    expect(() => pipe.transform({ page: '1' })).toThrow();
    expect(pipe.transform({})).toEqual({});
  });

  it.each(['0', '-1', '1.5', '9007199254740992'])(
    'rejects invalid route ID %s',
    (id) => {
      expect(() => new PositiveSafeIntegerPipe().transform(id)).toThrow();
    },
  );
});
