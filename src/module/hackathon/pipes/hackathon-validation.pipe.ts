import { BadRequestException, ValidationPipe } from '@nestjs/common';

export class HackathonValidationPipe extends ValidationPipe {
  constructor() {
    super({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      exceptionFactory: (errors) =>
        new BadRequestException(
          errors.map((error) => ({
            property: error.property,
            message: Object.values(error.constraints ?? {}).join(', '),
          })),
        ),
    });
  }
}
