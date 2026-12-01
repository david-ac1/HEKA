import {
  Controller,
  Get,
  Param,
  UseGuards,
  HttpCode,
} from '@nestjs/common';
import { AuthGuard, Roles, Session } from '@thallesp/nestjs-better-auth';
import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import { UserService } from './user.service';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('all')
  @UseGuards(AuthGuard)
  @Roles(['ADMIN'])
  @ResponseMessage('Users retrieved successfully')
  @HttpCode(200)
  async getAllUsers(@Session() session: { user?: { role?: string } }) {
    return this.userService.findAll();
  }

  @Get(':id')
  @UseGuards(AuthGuard)
  @ResponseMessage('User retrieved successfully')
  @HttpCode(200)
  async getUserById(@Param('id') id: string) {
    return this.userService.findOne(Number(id));
  }
}