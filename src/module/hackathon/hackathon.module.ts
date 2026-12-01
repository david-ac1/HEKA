import { Module } from '@nestjs/common';
import { HackathonService } from './hackathon.service';
import { HackathonController } from './hackathon.controller';
import { HackathonValidationPipe } from './pipes/hackathon-validation.pipe';
import { PositiveSafeIntegerPipe } from './pipes/positive-safe-integer.pipe';
import { RejectRequestBodyPipe } from './pipes/reject-request-body.pipe';
import { RejectUnexpectedFieldsPipe } from './pipes/reject-unexpected-fields.pipe';

@Module({
  controllers: [HackathonController],
  providers: [
    HackathonService,
    HackathonValidationPipe,
    PositiveSafeIntegerPipe,
    RejectRequestBodyPipe,
    RejectUnexpectedFieldsPipe,
  ],
})
export class HackathonModule {}
