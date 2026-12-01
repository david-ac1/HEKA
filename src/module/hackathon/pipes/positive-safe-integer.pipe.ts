import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

@Injectable()
export class PositiveSafeIntegerPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    if (!/^\d+$/.test(value)) {
      throw this.invalidId();
    }

    const id = Number(value);
    if (!Number.isSafeInteger(id) || id < 1) {
      throw this.invalidId();
    }

    return id;
  }

  private invalidId(): BadRequestException {
    return new BadRequestException([
      { property: 'id', message: 'id must be a positive safe integer' },
    ]);
  }
}
