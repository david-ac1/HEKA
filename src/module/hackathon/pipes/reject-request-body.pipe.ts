import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

@Injectable()
export class RejectRequestBodyPipe implements PipeTransform<unknown, undefined> {
  transform(value: unknown): undefined {
    if (value !== undefined) {
      throw new BadRequestException([
        { property: 'body', message: 'request body is not allowed' },
      ]);
    }

    return undefined;
  }
}
