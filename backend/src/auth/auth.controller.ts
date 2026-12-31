import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterSuperAdminDto } from './dto/register-super-admin.dto';
import { RegisterDto } from './dto/register.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import type { AuthenticatedUser } from './interfaces/authenticated-user.interface';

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
  registerSuperAdmin(
    @Body() dto: RegisterSuperAdminDto,
    @Headers('authorization') authorization?: string,
  ) {
    return this.auth.registerSuperAdmin(dto, authorization);
  }

  @Post('bootstrap-super-admin')
  @ApiOperation({ summary: 'Alias for register-super-admin' })
  bootstrapSuperAdmin(
    @Body() dto: RegisterSuperAdminDto,
    @Headers('authorization') authorization?: string,
  ) {
    return this.auth.registerSuperAdmin(dto, authorization);
  }

  @Post('login')
  @HttpCode(200)
  @ApiOperation({
    summary:
      'Login with email and password; all workspace/admin accounts receive an OTP challenge',
  })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Post('verify-otp')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Verify the login OTP and receive access and refresh tokens',
  })
  verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.auth.verifyOtp(dto);
  }

  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({ summary: 'Rotate refresh token and issue new tokens' })
  refresh(@Body() dto: RefreshTokenDto) {
    return this.auth.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(200)
  @ApiOperation({ summary: 'Revoke a refresh token' })
  logout(@Body() dto: RefreshTokenDto) {
    return this.auth.logout(dto.refreshToken);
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
