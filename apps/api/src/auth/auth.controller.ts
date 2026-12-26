import {
  Body,
  Controller,
  Delete,
  BadRequestException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { seconds, Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { CurrentUser } from './decorators/current-user.decorator';
import { Public } from './decorators/public.decorator';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ConfirmEmailChangeDto } from './dto/confirm-email-change.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RequestEmailChangeDto } from './dto/request-email-change.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { SetPasswordDto } from './dto/set-password.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { DiscordLinkErrorFilter } from './filters/discord-link-error.filter';
import { DiscordLoginErrorFilter } from './filters/discord-login-error.filter';
import { DiscordAuthGuard } from './guards/discord-auth.guard';
import { DiscordCallbackGuard } from './guards/discord-callback.guard';
import { DiscordLinkStartGuard } from './guards/discord-link-start.guard';
import { DiscordLinkGuard } from './guards/discord-link.guard';
import { TokenService } from './token.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
    private readonly tokens: TokenService,
  ) {}

  @Throttle({ default: { limit: 5, ttl: seconds(60) } })
  @Public()
  @Post('register')
  async register(
    @Body() dto: RegisterDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { user, accessToken, refreshToken } = await this.authService.register(
      dto,
      deviceOf(req),
    );
    this.setRefreshCookie(res, refreshToken);

    return { user, accessToken };
  }

  @Throttle({ default: { limit: 10, ttl: seconds(60) } })
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { user, accessToken, refreshToken } = await this.authService.login(
      dto,
      deviceOf(req),
    );
    this.setRefreshCookie(res, refreshToken);

    return { user, accessToken };
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = req.cookies?.['refresh_token'] as string | undefined;
    await this.authService.logout(token);

    res.clearCookie('refresh_token', { path: '/auth' });
    return { success: true };
  }

  @Get('me')
  me(@CurrentUser() user: { userId: string }) {
    return this.authService.me(user.userId);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const token = req.cookies?.['refresh_token'] as string | undefined;
    if (!token) {
      throw new UnauthorizedException('No refresh token.');
    }

    const { accessToken, refreshToken } = await this.authService.refresh(token);
    this.setRefreshCookie(res, refreshToken);

    return { accessToken };
  }

  private currentSid(req: Request) {
    return this.tokens.readSessionId(
      req.cookies?.['refresh_token'] as string | undefined,
    );
  }

  private setRefreshCookie(res: Response, token: string) {
    res.cookie('refresh_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/auth',
      maxAge: Number(this.config.getOrThrow<string>('JWT_REFRESH_TTL')) * 1000,
    });
  }

  @Public()
  @UseGuards(DiscordAuthGuard)
  @Get('discord')
  discordAuth() {
    // This route is protected by the DiscordAuthGuard, which will handle the redirect to Discord for authentication.
  }

  @Public()
  @UseFilters(DiscordLoginErrorFilter)
  @UseGuards(DiscordCallbackGuard)
  @Get('discord/callback')
  async discordAuthCallback(
    @CurrentUser() user: { userId: string },
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const refreshToken = await this.tokens.issueRefreshToken(
      user.userId,
      deviceOf(req),
    );
    this.setRefreshCookie(res, refreshToken);
    res.redirect(this.config.getOrThrow<string>('FRONTEND_URL'));
  }

  @Post('password')
  @HttpCode(HttpStatus.OK)
  setPassword(
    @CurrentUser() user: { userId: string },
    @Body() dto: SetPasswordDto,
  ) {
    return this.authService.setPassword(user.userId, dto.password);
  }

  @Post('discord/link/token')
  @HttpCode(HttpStatus.OK)
  async createDiscordLinkToken(@CurrentUser() user: { userId: string }) {
    const token = await this.tokens.issueLinkToken(user.userId);
    return { token };
  }

  @Public()
  @UseFilters(DiscordLinkErrorFilter)
  @UseGuards(DiscordLinkStartGuard)
  @Get('discord/link')
  discordLink() {
    // This route is protected by the DiscordLinkGuard, which will handle the redirect to Discord for linking.
  }

  @Public()
  @UseGuards(DiscordLinkGuard)
  @UseFilters(DiscordLinkErrorFilter)
  @Get('discord/link/callback')
  discordLinkCallback(@Res() res: Response) {
    res.redirect(
      `${this.config.getOrThrow<string>('FRONTEND_URL')}/settings?linked=discord`,
    );
  }

  @Delete('discord/unlink')
  @HttpCode(HttpStatus.OK)
  unlinkDiscord(@CurrentUser() user: { userId: string }) {
    return this.authService.unlinkDiscordAccount(user.userId);
  }

  @Get('sessions')
  async sessions(@CurrentUser() user: { userId: string }, @Req() req: Request) {
    return this.tokens.listSessions(user.userId, await this.currentSid(req));
  }

  @Post('sessions/revoke-others')
  @HttpCode(HttpStatus.OK)
  async revokeOtherSessions(
    @CurrentUser() user: { userId: string },
    @Req() req: Request,
  ) {
    const currentSid = await this.currentSid(req);

    if (!currentSid) {
      throw new BadRequestException('Sign in again to manage your devices.');
    }

    await this.tokens.revokeAllSessions(user.userId, currentSid);
    return { success: true };
  }

  @Delete('sessions/:sid')
  async revokeSession(
    @CurrentUser() user: { userId: string },
    @Param('sid', ParseUUIDPipe) sid: string,
    @Req() req: Request,
  ) {
    if (sid === (await this.currentSid(req))) {
      throw new BadRequestException('Use Sign out to end this session.');
    }

    await this.tokens.revokeSession(user.userId, sid);
    return { success: true };
  }

  @Post('password/change')
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @CurrentUser() user: { userId: string },
    @Body() dto: ChangePasswordDto,
    @Req() req: Request,
  ) {
    const currentSid = await this.currentSid(req);

    return this.authService.changePassword(
      user.userId,
      dto.currentPassword,
      dto.newPassword,
      currentSid,
    );
  }

  @Public()
  @Post('email/verify')
  @HttpCode(HttpStatus.OK)
  verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.authService.verifyEmail(dto.token);
  }

  @Post('email/verify/request')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: seconds(60) } })
  requestEmailVerification(@CurrentUser() user: { userId: string }) {
    return this.authService.requestEmailVerification(user.userId);
  }

  @Post('email/change')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: seconds(60) } })
  requestEmailChange(
    @CurrentUser() user: { userId: string },
    @Body() dto: RequestEmailChangeDto,
  ) {
    return this.authService.requestEmailChange(user.userId, dto);
  }

  @Public()
  @Post('email/change/confirm')
  @HttpCode(HttpStatus.OK)
  confirmEmailChange(@Body() dto: ConfirmEmailChangeDto) {
    return this.authService.confirmEmailChange(dto.token);
  }

  @Public()
  @Post('password/forgot')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: seconds(60) } })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.email);
  }

  @Public()
  @Post('password/reset')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: seconds(60) } })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.token, dto.password);
  }

  @Delete('account')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: seconds(60) } })
  async deleteAccount(
    @CurrentUser() user: { userId: string },
    @Body() dto: DeleteAccountDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.deleteAccount(user.userId, dto);
    res.clearCookie('refresh_token', { path: '/auth' });

    return result;
  }
}

function deviceOf(req: Request): string | null {
  return req.headers['user-agent']?.slice(0, 300) ?? null;
}
