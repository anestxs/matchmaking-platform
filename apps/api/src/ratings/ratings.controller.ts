import { Controller, Get } from '@nestjs/common';
import { RatingsService } from './ratings.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('ratings')
export class RatingsController {
  constructor(private readonly ratings: RatingsService) {}

  @Get('me')
  listMine(@CurrentUser() user: { userId: string }) {
    return this.ratings.listForUser(user.userId);
  }
}
