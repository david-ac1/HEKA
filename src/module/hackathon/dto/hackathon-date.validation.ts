import { TransformFnParams } from 'class-transformer';
import {
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

const RFC3339_DATE_TIME =
  /^(\d{4})-(\d{2})-(\d{2})[Tt](\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|z|([+-])(\d{2}):(\d{2}))$/;

export function transformRfc3339Date({
  value,
  obj,
  key,
}: TransformFnParams): unknown {
  const rawValue = obj?.[key];

  if (rawValue === undefined || rawValue instanceof Date) {
    return value;
  }

  if (typeof rawValue !== 'string') {
    return new Date(Number.NaN);
  }

  const match = rawValue.match(RFC3339_DATE_TIME);
  if (!match) {
    return new Date(Number.NaN);
  }

  const [, yearText, monthText, dayText, hourText, minuteText, secondText] =
    match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const offsetHour = match[9] ? Number(match[9]) : 0;
  const offsetMinute = match[10] ? Number(match[10]) : 0;

  if (
    year === 0 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > daysInMonth ||
    hour > 23 ||
    minute > 59 ||
    second > 59 ||
    offsetHour > 23 ||
    offsetMinute > 59 ||
    !Number.isFinite(Date.parse(rawValue))
  ) {
    return new Date(Number.NaN);
  }

  return value;
}

@ValidatorConstraint({ name: 'isFutureDate', async: false })
export class IsFutureDateConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return (
      !(value instanceof Date) ||
      !Number.isFinite(value.getTime()) ||
      value.getTime() > Date.now()
    );
  }

  defaultMessage(args: ValidationArguments): string {
    return `${args.property} must be a future date`;
  }
}
