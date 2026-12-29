import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import { QueryResultRow } from 'pg';
import { durationToSeconds } from '../common/utils/duration';
import { isUniqueViolation } from '../common/utils/pg-error';
import { DatabaseService } from '../database/database.service';
import { RedisService } from '../redis/redis.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RegisterSuperAdminDto } from './dto/register-super-admin.dto';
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

@Injectable()
export class AuthService {
  private readonly jwtSecret: string;
  private readonly refreshSecret: string;
  private readonly accessTtlSeconds: number;
  private readonly refreshTtlSeconds: number;

  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
    private readonly jwt: JwtService,
    private readonly passwords: PasswordService,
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

    return this.login({ email, password: dto.password });
  }

  async login(dto: LoginDto) {
    const email = this.normalizeEmail(dto.email);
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
      !(await this.passwords.verify(dto.password, row.password_hash))
    ) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const user = await this.getProfile(row.id);
    const tokens = await this.issueTokens(user);
    return { ...tokens, user };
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

  async authenticate(header?: string): Promise<AuthenticatedUser> {
    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedException(
        'Missing or invalid Authorization header',
      );
    }
    const token = header.slice(7).trim();
    if (!token) throw new UnauthorizedException('Missing access token');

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

  requireSuper(user: AuthenticatedUser): void {
    if (!user.roles.includes('super_admin')) {
      throw new ForbiddenException('Super admin permission required');
    }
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
