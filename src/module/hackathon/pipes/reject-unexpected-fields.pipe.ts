import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

@Injectable()
export class RejectUnexpectedFieldsPipe implements PipeTransform<unknown> {
  transform(value: unknown): unknown {
    if (value === null || typeof value !== 'object') {
      return value;
    }

    const fields = Object.keys(value);
    if (fields.length > 0) {
      throw new BadRequestException(
        fields.map((property) => ({
          property,
          message: `property ${property} should not exist`,
        })),
      );
    }

    return value;
  }
}
