import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  createHmac,
  randomInt,
  randomUUID,
  timingSafeEqual,
} from 'node:crypto';
import { QueryResultRow } from 'pg';
import { durationToSeconds } from '../common/utils/duration';
import { isUniqueViolation } from '../common/utils/pg-error';
import { DatabaseService } from '../database/database.service';
import { MailService } from '../mail/mail.service';
import { adminLoginOtpTemplate } from '../mail/templates';
import { RedisService } from '../redis/redis.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResendOtpDto } from './dto/resend-otp.dto';
import { RegisterSuperAdminDto } from './dto/register-super-admin.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { AuthenticatedUser } from './interfaces/authenticated-user.interface';
import { PasswordService } from './password.service';

const USER_PROFILE_QUERY = `
  SELECT
    u.id,
    u.email,
    u.display_name,
    u.is_active,
    u.created_at,
    COALESCE(array_agg(DISTINCT r.name) FILTER (WHERE r.name IS NOT NULL), '{}') AS roles,
    COALESCE(array_agg(DISTINCT p.key) FILTER (WHERE p.key IS NOT NULL), '{}') AS permissions
  FROM users u
  LEFT JOIN user_roles ur ON ur.user_id = u.id
  LEFT JOIN roles r ON r.id = ur.role_id
  LEFT JOIN role_permissions rp ON rp.role_id = r.id
  LEFT JOIN permissions p ON p.id = rp.permission_id
  WHERE u.id = $1
  GROUP BY u.id
`;

interface AccessTokenPayload {
  sub: string;
  email?: string;
  type?: string;
}

interface RefreshTokenPayload {
  sub: string;
  jti: string;
  type?: string;
}

interface OtpChallengePayload {
  sub: string;
  jti: string;
  type?: string;
}

const MAX_OTP_ATTEMPTS = 5;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly jwtSecret: string;
  private readonly refreshSecret: string;
  private readonly accessTtlSeconds: number;
  private readonly refreshTtlSeconds: number;
  private readonly otpTtlSeconds: number;
  private readonly registerSuperAdminEnabled: boolean;

  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
    private readonly jwt: JwtService,
    private readonly passwords: PasswordService,
    private readonly mail: MailService,
    config: ConfigService,
  ) {
    this.jwtSecret = config.getOrThrow<string>('JWT_SECRET');
    this.refreshSecret = config.getOrThrow<string>('REFRESH_SECRET');
    this.accessTtlSeconds = durationToSeconds(
      config.get<string>('JWT_EXPIRES_IN'),
      '1h',
    );
    this.refreshTtlSeconds = durationToSeconds(
      config.get<string>('REFRESH_EXPIRES_IN'),
      '7d',
    );
    this.otpTtlSeconds = durationToSeconds(
      config.get<string>('LOGIN_OTP_EXPIRES_IN'),
      '5m',
    );
    this.registerSuperAdminEnabled =
      (config.get<string>('REGISTER_SUPERADMIN') ?? 'false')
        .trim()
        .toLowerCase() === 'true';
  }

  async register(dto: RegisterDto): Promise<AuthenticatedUser> {
    const email = this.normalizeEmail(dto.email);
    const passwordHash = await this.passwords.hash(dto.password);

    let userId: string;
    try {
      userId = await this.db.transaction(async (client) => {
        const roleResult = await client.query<{ id: string }>(
          "SELECT id FROM roles WHERE name = 'user'",
        );
        const userRole = roleResult.rows[0];
        if (!userRole) throw new Error('Default "user" role is missing');

        const id = randomUUID();
        await client.query(
          `INSERT INTO users (id, email, password_hash, display_name)
           VALUES ($1, $2, $3, $4)`,
          [id, email, passwordHash, dto.displayName.trim()],
        );
        await client.query(
          'INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)',
          [id, userRole.id],
        );
        return id;
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Email already registered');
      }
      throw error;
    }

    return this.getProfile(userId);
  }

  async registerSuperAdmin(
    dto: RegisterSuperAdminDto,
    authorizationHeader?: string,
  ): Promise<{
    accessToken: string;
    refreshToken: string;
    tokenType: string;
    expiresIn: number;
    user: AuthenticatedUser;
  }> {
    if (!this.registerSuperAdminEnabled) {
      throw new UnauthorizedException('Super admin registration is disabled');
    }
    const email = this.normalizeEmail(dto.email);
    const passwordHash = await this.passwords.hash(dto.password);

    let allowedOperator = false;
    if (await this.superAdminExists()) {
      const actor = await this.authenticate(authorizationHeader);
      this.requireSuper(actor);
      allowedOperator = true;
    }

    try {
      await this.db.transaction(async (client) => {
        await client.query(
          "SELECT pg_advisory_xact_lock(hashtext('register_super_admin'))",
        );

        const existing = await client.query(
          `SELECT u.id
           FROM users u
           JOIN user_roles ur ON ur.user_id = u.id
           JOIN roles r ON r.id = ur.role_id
           WHERE r.name = 'super_admin'
           LIMIT 1`,
        );
        if (existing.rowCount && !allowedOperator) {
          throw new ForbiddenException(
            'A super admin already exists; sign in as super admin to register another',
          );
        }

        const roleResult = await client.query<{ id: string }>(
          "SELECT id FROM roles WHERE name = 'super_admin'",
        );
        const superAdminRole = roleResult.rows[0];
        if (!superAdminRole) throw new Error('super_admin role is missing');

        const id = randomUUID();
        await client.query(
          `INSERT INTO users (id, email, password_hash, display_name)
           VALUES ($1, $2, $3, $4)`,
          [
            id,
            email,
            passwordHash,
            (dto.displayName ?? 'Super Admin').trim() || 'Super Admin',
          ],
        );
        await client.query(
          'INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)',
          [id, superAdminRole.id],
        );
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Email already registered');
      }
      throw error;
    }

    const user = await this.authenticateCredentials(email, dto.password);
    const tokens = await this.issueTokens(user);
    return { ...tokens, user };
  }

  async login(dto: LoginDto) {
    const user = await this.authenticateCredentials(dto.email, dto.password);
    if (this.requiresOtp(user)) {
      return this.createLoginChallenge(user);
    }
    const tokens = await this.issueTokens(user);
    return { ...tokens, user };
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const payload = await this.verifyToken<OtpChallengePayload>(
      dto.challengeToken,
      this.jwtSecret,
    );
    if (
      payload.type !== 'otp' ||
      typeof payload.sub !== 'string' ||
      typeof payload.jti !== 'string'
    ) {
      throw new UnauthorizedException('Invalid verification session');
    }

    const challenge = await this.redis.getLoginChallenge(payload.jti);
    if (!challenge || challenge.userId !== payload.sub) {
      throw new UnauthorizedException(
        'Verification session has expired. Please sign in again.',
      );
    }
    if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
      await this.redis.deleteLoginChallenge(payload.jti);
      throw new UnauthorizedException(
        'Too many invalid verification attempts. Please sign in again.',
      );
    }

    const providedHash = this.hashOtp(payload.jti, dto.code);
    if (!this.codesMatch(providedHash, challenge.codeHash)) {
      const updated = await this.redis.incrementLoginChallengeAttempts(
        payload.jti,
      );
      if (!updated || updated.attempts >= MAX_OTP_ATTEMPTS) {
        await this.redis.deleteLoginChallenge(payload.jti);
        throw new UnauthorizedException(
          'Too many invalid verification attempts. Please sign in again.',
        );
      }
      throw new UnauthorizedException('Invalid verification code');
    }

    await this.redis.deleteLoginChallenge(payload.jti);

    let user: AuthenticatedUser;
    try {
      user = await this.getProfile(payload.sub);
    } catch {
      throw new UnauthorizedException('Account no longer exists');
    }
    if (!user.isActive) {
      throw new UnauthorizedException('Account is inactive');
    }

    const tokens = await this.issueTokens(user);
    return { ...tokens, user };
  }

  async resendOtp(dto: ResendOtpDto) {
    const payload = await this.verifyToken<OtpChallengePayload>(
      dto.challengeToken,
      this.jwtSecret,
    );
    if (
      payload.type !== 'otp' ||
      typeof payload.sub !== 'string' ||
      typeof payload.jti !== 'string'
    ) {
      throw new UnauthorizedException('Invalid verification session');
    }

    const challenge = await this.redis.getLoginChallenge(payload.jti);
    if (!challenge || challenge.userId !== payload.sub) {
      throw new UnauthorizedException(
        'Verification session has expired. Please sign in again.',
      );
    }

    let user: AuthenticatedUser;
    try {
      user = await this.getProfile(payload.sub);
    } catch {
      throw new UnauthorizedException('Account no longer exists');
    }
    if (!user.isActive) {
      throw new UnauthorizedException('Account is inactive');
    }

    const result = await this.createLoginChallenge(user);
    await this.redis.deleteLoginChallenge(payload.jti);
    return result;
  }

  async refresh(refreshToken: string) {
    const payload = await this.verifyToken<RefreshTokenPayload>(
      refreshToken,
      this.refreshSecret,
    );
    if (
      payload.type !== 'refresh' ||
      typeof payload.sub !== 'string' ||
      typeof payload.jti !== 'string'
    ) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const storedUserId = await this.redis.getRefreshSession(payload.jti);
    if (!storedUserId || storedUserId !== payload.sub) {
      throw new UnauthorizedException(
        'Refresh token is invalid or has been revoked',
      );
    }

    // Rotate the refresh token: the old token can only be used once.
    await this.redis.deleteRefreshSession(payload.jti);

    let user: AuthenticatedUser;
    try {
      user = await this.getProfile(payload.sub);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
    if (!user.isActive) {
      throw new UnauthorizedException('Account is inactive');
    }

    const tokens = await this.issueTokens(user);
    return { ...tokens, user };
  }

  async logout(refreshToken: string): Promise<{ success: boolean }> {
    try {
      const payload = await this.verifyToken<RefreshTokenPayload>(
        refreshToken,
        this.refreshSecret,
      );
      if (payload.type === 'refresh' && typeof payload.jti === 'string') {
        await this.redis.deleteRefreshSession(payload.jti);
      }
    } catch {
      // Logout is idempotent: an invalid or already-revoked token still succeeds.
    }
    return { success: true };
  }

  async authenticate(
    header?: string,
    cookieToken?: string,
  ): Promise<AuthenticatedUser> {
    let token: string | undefined;
    if (header?.startsWith('Bearer ')) {
      token = header.slice(7).trim();
    } else if (cookieToken?.trim()) {
      token = cookieToken.trim();
    }
    if (!token) {
      throw new UnauthorizedException(
        'Missing or invalid Authorization header',
      );
    }

    const payload = await this.verifyToken<AccessTokenPayload>(
      token,
      this.jwtSecret,
    );
    if (payload.type !== 'access' || typeof payload.sub !== 'string') {
      throw new UnauthorizedException('Invalid access token');
    }

    let user: AuthenticatedUser;
    try {
      user = await this.getProfile(payload.sub);
    } catch {
      throw new UnauthorizedException('Account no longer exists');
    }
    if (!user.isActive) {
      throw new UnauthorizedException('Account is inactive');
    }
    return user;
  }

  async getProfile(userId: string): Promise<AuthenticatedUser> {
    const result = await this.db.query(USER_PROFILE_QUERY, [userId]);
    const row = result.rows[0];
    if (!row) throw new NotFoundException('User not found');
    return this.toProfile(row);
  }

  async updateProfile(
    userId: string,
    dto: UpdateProfileDto,
  ): Promise<AuthenticatedUser> {
    if (!dto.displayName && !dto.newPassword) {
      throw new BadRequestException('Provide a display name or new password');
    }

    const userResult = await this.db.query<{
      password_hash: string;
    }>('SELECT password_hash FROM users WHERE id = $1', [userId]);
    const existing = userResult.rows[0];
    if (!existing) throw new NotFoundException('User not found');

    let nextPasswordHash: string | undefined;
    if (dto.newPassword) {
      if (!dto.currentPassword) {
        throw new BadRequestException(
          'Enter your current password to set a new password',
        );
      }
      const matches = await this.passwords.verify(
        dto.currentPassword,
        existing.password_hash,
      );
      if (!matches) {
        throw new UnauthorizedException('Current password is incorrect');
      }
      nextPasswordHash = await this.passwords.hash(dto.newPassword);
    }

    await this.db.query(
      `UPDATE users SET
         display_name = COALESCE($2, display_name),
         password_hash = COALESCE($3, password_hash),
         updated_at = NOW()
       WHERE id = $1`,
      [userId, dto.displayName?.trim() || null, nextPasswordHash ?? null],
    );

    return this.getProfile(userId);
  }

  requireSuper(user: AuthenticatedUser): void {
    if (!user.roles.includes('super_admin')) {
      throw new ForbiddenException('Super admin permission required');
    }
  }

  private async authenticateCredentials(
    rawEmail: string,
    password: string,
  ): Promise<AuthenticatedUser> {
    const email = this.normalizeEmail(rawEmail);
    const result = await this.db.query<{
      id: string;
      password_hash: string;
      is_active: boolean;
    }>('SELECT id, password_hash, is_active FROM users WHERE email = $1', [
      email,
    ]);
    const row = result.rows[0];
    if (
      !row ||
      !row.is_active ||
      !(await this.passwords.verify(password, row.password_hash))
    ) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.getProfile(row.id);
  }

  private requiresOtp(user: AuthenticatedUser): boolean {
    // Every workspace/admin account must complete OTP verification on login,
    // regardless of whether it uses a built-in or custom role. The public
    // "user" role is not an admin role.
    return user.roles.some((role) => role !== 'user');
  }

  private async createLoginChallenge(user: AuthenticatedUser) {
    const jti = randomUUID();
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const challengeToken = await this.jwt.signAsync(
      { sub: user.id, jti, type: 'otp' },
      { secret: this.jwtSecret, expiresIn: this.otpTtlSeconds },
    );
    await this.redis.setLoginChallenge(
      jti,
      {
        userId: user.id,
        codeHash: this.hashOtp(jti, code),
        attempts: 0,
      },
      this.otpTtlSeconds,
    );

    try {
      await this.mail.sendTemplate(
        adminLoginOtpTemplate,
        {
          displayName: user.displayName,
          code,
          expiresInMinutes: Math.max(1, Math.ceil(this.otpTtlSeconds / 60)),
        },
        { to: user.email, tags: ['auth'] },
      );
    } catch (error) {
      await this.redis.deleteLoginChallenge(jti);
      this.logger.error(
        `Failed to send admin login OTP for user ${user.id}: ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
      );
      throw new ServiceUnavailableException(
        'Unable to send the verification code. Please try again later.',
      );
    }

    return {
      requiresOtp: true as const,
      challengeToken,
      expiresIn: this.otpTtlSeconds,
    };
  }

  private hashOtp(jti: string, code: string): string {
    return createHmac('sha256', this.jwtSecret)
      .update(`${jti}:${code}`)
      .digest('hex');
  }

  private codesMatch(provided: string, expected: string): boolean {
    const left = Buffer.from(provided);
    const right = Buffer.from(expected);
    return left.length === right.length && timingSafeEqual(left, right);
  }

  private async issueTokens(user: AuthenticatedUser) {
    const jti = randomUUID();
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(
        { sub: user.id, email: user.email, type: 'access' },
        { secret: this.jwtSecret, expiresIn: this.accessTtlSeconds },
      ),
      this.jwt.signAsync(
        { sub: user.id, jti, type: 'refresh' },
        { secret: this.refreshSecret, expiresIn: this.refreshTtlSeconds },
      ),
    ]);
    await this.redis.setRefreshSession(jti, user.id, this.refreshTtlSeconds);
    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: this.accessTtlSeconds,
    };
  }

  private async verifyToken<T extends object>(
    token: string,
    secret: string,
  ): Promise<T> {
    try {
      return await this.jwt.verifyAsync<T>(token, { secret });
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  private async superAdminExists(): Promise<boolean> {
    const result = await this.db.query(
      `SELECT 1
       FROM users u
       JOIN user_roles ur ON ur.user_id = u.id
       JOIN roles r ON r.id = ur.role_id
       WHERE r.name = 'super_admin'
       LIMIT 1`,
    );
    return (result.rowCount ?? 0) > 0;
  }

  private toProfile(row: QueryResultRow): AuthenticatedUser {
    const roles = (row.roles as string[]) ?? [];
    const permissions = (row.permissions as string[]) ?? [];
    const role = roles.includes('super_admin')
      ? 'super_admin'
      : (roles[0] ?? 'user');
    return {
      id: row.id as string,
      email: row.email as string,
      displayName: row.display_name as string,
      isActive: row.is_active as boolean,
      createdAt: row.created_at as Date,
      roles,
      role,
      permissions,
      scope: permissions,
    };
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }
}
