import { Transform } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

function transformPositiveInteger(value: unknown): unknown {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    return value;
  }

  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : value;
}

export class ListHackathonsQueryDto {
  @Transform(({ value }) =>
    value === undefined ? 1 : transformPositiveInteger(value),
  )
  @IsInt()
  @Min(1)
  @Max(Number.MAX_SAFE_INTEGER)
  page = 1;

  @Transform(({ value }) =>
    value === undefined ? 20 : transformPositiveInteger(value),
  )
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;
}
