import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { seconds, Throttle } from '@nestjs/throttler';
import { AVATAR_MAX_BYTES } from './avatar-image';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get(':id')
  profile(@Param('id', ParseUUIDPipe) id: string) {
    return this.users.profile(id);
  }

  @Patch('me')
  updateProfile(
    @CurrentUser() user: { userId: string },
    @Body() dto: UpdateProfileDto,
  ) {
    return this.users.updateProfile(user.userId, dto);
  }

  @Post('me/avatar')
  @Throttle({ default: { limit: 10, ttl: seconds(60) } })
  @UseInterceptors(
    FileInterceptor('avatar', { limits: { fileSize: AVATAR_MAX_BYTES } }),
  )
  updateAvatar(
    @CurrentUser() user: { userId: string },
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    if (!file) {
      throw new BadRequestException('Choose an image to upload.');
    }

    return this.users.updateAvatar(user.userId, file.buffer);
  }

  @Delete('me/avatar')
  removeAvatar(@CurrentUser() user: { userId: string }) {
    return this.users.removeAvatar(user.userId);
  }
}
