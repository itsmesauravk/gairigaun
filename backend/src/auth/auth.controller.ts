import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Patch,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import {
  REFRESH_COOKIE,
  clearAuthCookies,
  getCookie,
  setAuthCookies,
} from './auth-cookies';
import { AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterSuperAdminDto } from './dto/register-super-admin.dto';
import { RegisterDto } from './dto/register.dto';
import { ResendOtpDto } from './dto/resend-otp.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import type { AuthenticatedUser } from './interfaces/authenticated-user.interface';

type TokenResponse = {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
};

function hasTokens(result: unknown): result is TokenResponse {
  return (
    typeof result === 'object' &&
    result !== null &&
    'accessToken' in result &&
    'refreshToken' in result
  );
}

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a regular user account' })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('register-super-admin')
  @ApiOperation({
    summary:
      'Register a super admin (bootstrap when none exists, otherwise requires super admin)',
  })
  async registerSuperAdmin(
    @Body() dto: RegisterSuperAdminDto,
    @Res({ passthrough: true }) response: Response,
    @Headers('authorization') authorization?: string,
  ) {
    const result = await this.auth.registerSuperAdmin(dto, authorization);
    if (hasTokens(result)) setAuthCookies(response, result);
    return result;
  }

  @Post('bootstrap-super-admin')
  @ApiOperation({ summary: 'Alias for register-super-admin' })
  async bootstrapSuperAdmin(
    @Body() dto: RegisterSuperAdminDto,
    @Res({ passthrough: true }) response: Response,
    @Headers('authorization') authorization?: string,
  ) {
    const result = await this.auth.registerSuperAdmin(dto, authorization);
    if (hasTokens(result)) setAuthCookies(response, result);
    return result;
  }

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({
    summary:
      'Login with email and password; all workspace/admin accounts receive an OTP challenge',
  })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.auth.login(dto);
    if (hasTokens(result)) setAuthCookies(response, result);
    return result;
  }

  @Post('verify-otp')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Verify the login OTP and receive access and refresh tokens',
  })
  async verifyOtp(
    @Body() dto: VerifyOtpDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.auth.verifyOtp(dto);
    setAuthCookies(response, result);
    return result;
  }

  @Post('resend-otp')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Send a new login OTP for an active verification session',
  })
  resendOtp(@Body() dto: ResendOtpDto) {
    return this.auth.resendOtp(dto);
  }

  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({ summary: 'Rotate refresh token and issue new tokens' })
  async refresh(
    @Body() dto: RefreshTokenDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const refreshToken =
      dto?.refreshToken?.trim() ||
      getCookie(request.headers.cookie, REFRESH_COOKIE);
    if (!refreshToken) {
      clearAuthCookies(response);
      throw new UnauthorizedException('Not authenticated');
    }
    try {
      const result = await this.auth.refresh(refreshToken);
      setAuthCookies(response, result);
      return result;
    } catch (error) {
      clearAuthCookies(response);
      throw error;
    }
  }

  @Post('logout')
  @HttpCode(200)
  @ApiOperation({ summary: 'Revoke a refresh token and clear auth cookies' })
  async logout(
    @Body() dto: RefreshTokenDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const refreshToken =
      dto?.refreshToken?.trim() ||
      getCookie(request.headers.cookie, REFRESH_COOKIE);
    if (refreshToken) await this.auth.logout(refreshToken);
    clearAuthCookies(response);
    return { success: true };
  }

  @Get('me')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the currently authenticated user' })
  me(@CurrentUser() user: AuthenticatedUser) {
    return user;
  }

  @Patch('me')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update the current user profile or password' })
  updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.auth.updateProfile(user.id, dto);
  }
}
