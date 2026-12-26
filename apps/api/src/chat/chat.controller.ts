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
  Query,
} from '@nestjs/common';
import { seconds, Throttle } from '@nestjs/throttler';
import { ChatService } from './chat.service';
import { AddMembersDto } from './dto/add-members.dto';
import { CreateGroupDto } from './dto/create-group.dto';
import { GroupNameDto } from './dto/group-name.dto';
import { MessageBodyDto } from './dto/message-body.dto';
import { MessagesQueryDto } from './dto/messages-query.dto';
import { OpenDirectDto } from './dto/open-direct.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { SetRoleDto } from './dto/set-role.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('chats')
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get()
  list(@CurrentUser() user: { userId: string }) {
    return this.chat.list(user.userId);
  }

  @Post('direct')
  @HttpCode(HttpStatus.OK)
  openDirect(
    @CurrentUser() user: { userId: string },
    @Body() { userId }: OpenDirectDto,
  ) {
    return this.chat.openDirect(user.userId, userId);
  }

  @Post('groups')
  createGroup(
    @CurrentUser() user: { userId: string },
    @Body() dto: CreateGroupDto,
  ) {
    return this.chat.createGroup(user.userId, dto);
  }

  @Get(':id')
  get(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.chat.get(user.userId, id);
  }

  @Get(':id/messages')
  messages(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Query() { cursor }: MessagesQueryDto,
  ) {
    return this.chat.messages(user.userId, id, cursor);
  }

  @Post(':id/messages')
  @Throttle({ default: { limit: 20, ttl: seconds(10) } })
  send(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { body, replyToId }: SendMessageDto,
  ) {
    return this.chat.send(user.userId, id, body, replyToId);
  }

  @Patch(':id/messages/:messageId')
  editMessage(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Param('messageId', ParseUUIDPipe) messageId: string,
    @Body() { body }: MessageBodyDto,
  ) {
    return this.chat.editMessage(user.userId, id, messageId, body);
  }

  @Delete(':id/messages/:messageId')
  deleteMessage(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Param('messageId', ParseUUIDPipe) messageId: string,
  ) {
    return this.chat.deleteMessage(user.userId, id, messageId);
  }

  @Post(':id/read')
  @HttpCode(HttpStatus.NO_CONTENT)
  markRead(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.chat.markRead(user.userId, id);
  }

  @Patch(':id')
  rename(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { name }: GroupNameDto,
  ) {
    return this.chat.rename(user.userId, id, name);
  }

  @Post(':id/members')
  @HttpCode(HttpStatus.OK)
  addMembers(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { userIds }: AddMembersDto,
  ) {
    return this.chat.addMembers(user.userId, id, userIds);
  }

  @Delete(':id/members/:userId')
  removeMember(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) targetId: string,
  ) {
    return this.chat.removeMember(user.userId, id, targetId);
  }

  @Patch(':id/members/:userId')
  setRole(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) targetId: string,
    @Body() { role }: SetRoleDto,
  ) {
    return this.chat.setRole(user.userId, id, targetId, role);
  }

  @Post(':id/leave')
  @HttpCode(HttpStatus.OK)
  leave(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.chat.leave(user.userId, id);
  }
}
