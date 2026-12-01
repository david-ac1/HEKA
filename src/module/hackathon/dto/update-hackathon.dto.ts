import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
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

export class UpdateHackathonDto {
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MinLength(3)
  name?: string;

  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsString()
  @MinLength(10)
  @MaxLength(1000)
  description?: string | null;

  @Type(() => Date)
  @Transform(transformRfc3339Date)
  @ValidateIf((_object, value) => value !== undefined)
  @IsDate()
  @Validate(IsFutureDateConstraint)
  startsAt?: Date;

  @Type(() => Date)
  @Transform(transformRfc3339Date)
  @ValidateIf((_object, value) => value !== undefined)
  @IsDate()
  @Validate(IsFutureDateConstraint)
  endsAt?: Date;

  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;
}
