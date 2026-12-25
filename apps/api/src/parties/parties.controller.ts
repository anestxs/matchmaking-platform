import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { seconds, Throttle } from '@nestjs/throttler';
import { InviteToPartyDto } from './dto/invite-to-party.dto';
import { RequestToJoinDto } from './dto/request-to-join.dto';
import { UpdatePartyDto } from './dto/update-party.dto';
import { PartiesService } from './parties.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('party')
export class PartiesController {
  constructor(private readonly parties: PartiesService) {}

  @Get()
  get(@CurrentUser() user: { userId: string }) {
    return this.parties.get(user.userId);
  }

  @Post()
  create(@CurrentUser() user: { userId: string }) {
    return this.parties.create(user.userId);
  }

  @Patch()
  updateMode(
    @CurrentUser() user: { userId: string },
    @Body() dto: UpdatePartyDto,
  ) {
    return this.parties.updateMode(user.userId, dto.mode);
  }

  @Post('leave')
  @HttpCode(HttpStatus.OK)
  leave(@CurrentUser() user: { userId: string }) {
    return this.parties.leave(user.userId);
  }

  @Delete('members/:userId')
  kick(
    @CurrentUser() user: { userId: string },
    @Param('userId', ParseUUIDPipe) memberId: string,
  ) {
    return this.parties.kick(user.userId, memberId);
  }

  @Post('members/:userId/leader')
  @HttpCode(HttpStatus.OK)
  transferLeadership(
    @CurrentUser() user: { userId: string },
    @Param('userId', ParseUUIDPipe) memberId: string,
  ) {
    return this.parties.transferLeadership(user.userId, memberId);
  }

  @Post('invitations')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: seconds(60) } })
  invite(
    @CurrentUser() user: { userId: string },
    @Body() dto: InviteToPartyDto,
  ) {
    return this.parties.invite(user.userId, dto);
  }

  @Post('invitations/:id/accept')
  @HttpCode(HttpStatus.OK)
  accept(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.parties.accept(user.userId, id);
  }

  @Post('invitations/:id/decline')
  @HttpCode(HttpStatus.OK)
  decline(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.parties.decline(user.userId, id);
  }

  @Delete('invitations/:id')
  cancelInvitation(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.parties.cancelInvitation(user.userId, id);
  }

  @Post('join-requests')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: seconds(60) } })
  requestToJoin(
    @CurrentUser() user: { userId: string },
    @Body() dto: RequestToJoinDto,
  ) {
    return this.parties.requestToJoin(user.userId, dto);
  }

  @Delete('join-requests/:id')
  cancelJoinRequest(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.parties.cancelJoinRequest(user.userId, id);
  }

  @Post('join-requests/:id/accept')
  @HttpCode(HttpStatus.OK)
  acceptJoinRequest(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.parties.acceptJoinRequest(user.userId, id);
  }

  @Post('join-requests/:id/decline')
  @HttpCode(HttpStatus.OK)
  declineJoinRequest(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.parties.declineJoinRequest(user.userId, id);
  }
}
