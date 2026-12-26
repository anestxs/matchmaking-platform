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
import { CreateTournamentDto } from './dto/create-tournament.dto';
import { InviteToTournamentDto } from './dto/invite-to-tournament.dto';
import { JoinTournamentDto } from './dto/join-tournament.dto';
import { MoveToTeamDto } from './dto/move-to-team.dto';
import { SetLockedDto } from './dto/set-locked.dto';
import { SetParticipantRoleDto } from './dto/set-participant-role.dto';
import { SwapParticipantsDto } from './dto/swap-participants.dto';
import { TournamentsService } from './tournaments.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('tournaments')
export class TournamentsController {
  constructor(private readonly tournaments: TournamentsService) {}

  @Get('current')
  current(@CurrentUser() user: { userId: string }) {
    return this.tournaments.current(user.userId);
  }

  @Get('invitations')
  invitations(@CurrentUser() user: { userId: string }) {
    return this.tournaments.invitations(user.userId);
  }

  @Post()
  create(
    @CurrentUser() user: { userId: string },
    @Body() dto: CreateTournamentDto,
  ) {
    return this.tournaments.create(user.userId, dto);
  }

  @Post('join')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: seconds(60) } })
  join(
    @CurrentUser() user: { userId: string },
    @Body() { code }: JoinTournamentDto,
  ) {
    return this.tournaments.join(user.userId, code);
  }

  @Post('invitations/:invitationId/accept')
  @HttpCode(HttpStatus.OK)
  accept(
    @CurrentUser() user: { userId: string },
    @Param('invitationId', ParseUUIDPipe) invitationId: string,
  ) {
    return this.tournaments.accept(user.userId, invitationId);
  }

  @Post('invitations/:invitationId/decline')
  @HttpCode(HttpStatus.OK)
  decline(
    @CurrentUser() user: { userId: string },
    @Param('invitationId', ParseUUIDPipe) invitationId: string,
  ) {
    return this.tournaments.decline(user.userId, invitationId);
  }

  @Post(':id/invitations')
  @Throttle({ default: { limit: 20, ttl: seconds(60) } })
  invite(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: InviteToTournamentDto,
  ) {
    return this.tournaments.invite(user.userId, id, dto);
  }

  @Delete(':id/invitations/:invitationId')
  cancelInvitation(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Param('invitationId', ParseUUIDPipe) invitationId: string,
  ) {
    return this.tournaments.cancelInvitation(user.userId, id, invitationId);
  }

  @Patch(':id/participants/:userId')
  setRole(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) targetId: string,
    @Body() { role }: SetParticipantRoleDto,
  ) {
    return this.tournaments.setRole(user.userId, id, targetId, role);
  }

  @Patch(':id/participants/:userId/team')
  moveToTeam(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) targetId: string,
    @Body() { team }: MoveToTeamDto,
  ) {
    return this.tournaments.moveToTeam(user.userId, id, targetId, team);
  }

  @Patch(':id/participants/:userId/swap')
  swap(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) targetId: string,
    @Body() { withUserId }: SwapParticipantsDto,
  ) {
    return this.tournaments.swap(user.userId, id, targetId, withUserId);
  }

  @Patch(':id/participants/:userId/lock')
  setLocked(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) targetId: string,
    @Body() { locked }: SetLockedDto,
  ) {
    return this.tournaments.setLocked(user.userId, id, targetId, locked);
  }

  @Post(':id/start')
  @HttpCode(HttpStatus.OK)
  start(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.tournaments.start(user.userId, id);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.tournaments.cancel(user.userId, id);
  }

  @Post(':id/leave')
  @HttpCode(HttpStatus.OK)
  leave(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.tournaments.leave(user.userId, id);
  }

  @Post(':id/dismiss')
  @HttpCode(HttpStatus.OK)
  dismiss(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.tournaments.dismiss(user.userId, id);
  }
}
