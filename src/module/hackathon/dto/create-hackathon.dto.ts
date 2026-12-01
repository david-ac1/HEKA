import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  Validate,
  ValidateIf,
} from 'class-validator';
import {
  IsFutureDateConstraint,
  transformRfc3339Date,
} from './hackathon-date.validation';
import { Transform } from 'class-transformer';

export class CreateHackathonDto {
  @IsString()
  @MinLength(3)
  name: string;

  @IsOptional()
  @IsString()
  @MinLength(10)
  @MaxLength(1000)
  description?: string | null;

  @Type(() => Date)
  @Transform(transformRfc3339Date)
  @IsDate()
  @Validate(IsFutureDateConstraint)
  startsAt: Date;

  @Type(() => Date)
  @Transform(transformRfc3339Date)
  @IsDate()
  @Validate(IsFutureDateConstraint)
  endsAt: Date;

  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;
}
