import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  InternalServerErrorException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import {
  AuthGuard,
  Roles,
  Session,
  type UserSession,
} from '@thallesp/nestjs-better-auth';
import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import type { Auth } from '../../lib/auth/auth';
import { CreateHackathonDto } from './dto/create-hackathon.dto';
import { ListHackathonsQueryDto } from './dto/list-hackathons-query.dto';
import { UpdateHackathonDto } from './dto/update-hackathon.dto';
import { HackathonService } from './hackathon.service';
import { HackathonValidationPipe } from './pipes/hackathon-validation.pipe';
import { PositiveSafeIntegerPipe } from './pipes/positive-safe-integer.pipe';
import { RejectRequestBodyPipe } from './pipes/reject-request-body.pipe';
import { RejectUnexpectedFieldsPipe } from './pipes/reject-unexpected-fields.pipe';

@Controller('hackathon')
@UseGuards(AuthGuard)
@UsePipes(HackathonValidationPipe)
export class HackathonController {
  constructor(private readonly hackathonService: HackathonService) {}

  @Get()
  @HttpCode(200)
  async findAll(
    @Query() query: ListHackathonsQueryDto,
    @Body(RejectUnexpectedFieldsPipe) _body: Record<string, unknown>,
  ) {
    return this.hackathonService.findAll(query);
  }

  @Get(':id')
  @HttpCode(200)
  async findOne(
    @Param('id', PositiveSafeIntegerPipe) id: number,
    @Query(RejectUnexpectedFieldsPipe) _query: Record<string, unknown>,
    @Body(RejectUnexpectedFieldsPipe) _body: Record<string, unknown>,
  ) {
    return this.hackathonService.findOne(id);
  }

  @Post()
  @Roles(['ADMIN'])
  @ResponseMessage('Hackathon created successfully')
  @HttpCode(201)
  async create(
    @Body() dto: CreateHackathonDto,
    @Session() session: UserSession<Auth>,
    @Query(RejectUnexpectedFieldsPipe) _query: Record<string, unknown>,
  ) {
    return this.hackathonService.create(dto, this.getAuthenticatedUserId(session));
  }

  @Post(':id/join')
  @Roles(['PARTICIPANT'])
  @ResponseMessage('Hackathon joined successfully')
  @HttpCode(201)
  async join(
    @Param('id', PositiveSafeIntegerPipe) id: number,
    @Session() session: UserSession<Auth>,
    @Body(RejectRequestBodyPipe) _body: unknown,
    @Query(RejectUnexpectedFieldsPipe) _query: Record<string, unknown>,
  ) {
    return this.hackathonService.join(id, this.getAuthenticatedUserId(session));
  }

  @Patch(':id')
  @Roles(['ADMIN'])
  @ResponseMessage('Hackathon updated successfully')
  @HttpCode(200)
  async update(
    @Param('id', PositiveSafeIntegerPipe) id: number,
    @Body() dto: UpdateHackathonDto,
    @Query(RejectUnexpectedFieldsPipe) _query: Record<string, unknown>,
  ) {
    return this.hackathonService.update(id, dto);
  }

  @Delete(':id')
  @Roles(['ADMIN'])
  @ResponseMessage('Hackathon deleted successfully')
  @HttpCode(200)
  async remove(
    @Param('id', PositiveSafeIntegerPipe) id: number,
    @Query(RejectUnexpectedFieldsPipe) _query: Record<string, unknown>,
    @Body(RejectUnexpectedFieldsPipe) _body: Record<string, unknown>,
  ) {
    return this.hackathonService.remove(id);
  }

  private getAuthenticatedUserId(session: UserSession<Auth>): number {
    const userId = Number(session.user.id);
    if (!Number.isSafeInteger(userId) || userId < 1) {
      throw new InternalServerErrorException(
        'Authenticated user ID is not a positive safe integer',
      );
    }

    return userId;
  }
}
