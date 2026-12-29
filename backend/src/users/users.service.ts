import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PoolClient } from 'pg';
import { AuthService } from '../auth/auth.service';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { PasswordService } from '../auth/password.service';
import { isUniqueViolation } from '../common/utils/pg-error';
import { DatabaseService } from '../database/database.service';
import { AssignRolesDto } from './dto/assign-roles.dto';
import { CreateAdminDto } from './dto/create-admin.dto';

interface RoleRow {
  id: string;
  name: string;
}

@Injectable()
export class UsersService {
  constructor(
    private readonly db: DatabaseService,
    private readonly auth: AuthService,
    private readonly passwords: PasswordService,
  ) {}

  async listUsers() {
    const result = await this.db.query(
      `SELECT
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
       GROUP BY u.id
       ORDER BY u.created_at DESC`,
    );

    return result.rows.map((row) => ({
      id: row.id as string,
      email: row.email as string,
      displayName: row.display_name as string,
      isActive: row.is_active as boolean,
      createdAt: row.created_at as Date,
      roles: (row.roles as string[]) ?? [],
      permissions: (row.permissions as string[]) ?? [],
    }));
  }

  async createAdmin(dto: CreateAdminDto): Promise<AuthenticatedUser> {
    const email = dto.email.trim().toLowerCase();
    const passwordHash = await this.passwords.hash(dto.password);

    let userId: string;
    try {
      userId = await this.db.transaction(async (client) => {
        const roles = await this.resolveRoles(client, dto.roleIds);
        const id = randomUUID();
        await client.query(
          `INSERT INTO users (id, email, password_hash, display_name)
           VALUES ($1, $2, $3, $4)`,
          [id, email, passwordHash, dto.displayName?.trim() || email],
        );
        await this.insertUserRoles(client, id, roles);
        return id;
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Email already registered');
      }
      throw error;
    }

    return this.auth.getProfile(userId);
  }

  async assignRoles(
    userId: string,
    dto: AssignRolesDto,
  ): Promise<AuthenticatedUser> {
    await this.db.transaction(async (client) => {
      const userResult = await client.query(
        'SELECT id FROM users WHERE id = $1 FOR UPDATE',
        [userId],
      );
      if (!userResult.rowCount) throw new NotFoundException('User not found');

      const newRoles = await this.resolveRoles(client, dto.roleIds);
      const currentRoleResult = await client.query<{ name: string }>(
        `SELECT r.name
         FROM user_roles ur
         JOIN roles r ON r.id = ur.role_id
         WHERE ur.user_id = $1`,
        [userId],
      );
      const currentRoleNames = currentRoleResult.rows.map((row) => row.name);
      const newRoleNames = newRoles.map((role) => role.name);

      if (
        currentRoleNames.includes('super_admin') &&
        !newRoleNames.includes('super_admin')
      ) {
        const otherSuperAdmins = await client.query<{ count: number }>(
          `SELECT COUNT(*)::int AS count
           FROM user_roles ur
           JOIN roles r ON r.id = ur.role_id
           WHERE r.name = 'super_admin' AND ur.user_id <> $1`,
          [userId],
        );
        if ((otherSuperAdmins.rows[0]?.count ?? 0) === 0) {
          throw new BadRequestException('Cannot remove the last super admin');
        }
      }

      await client.query('DELETE FROM user_roles WHERE user_id = $1', [userId]);
      await this.insertUserRoles(client, userId, newRoles);
    });

    return this.auth.getProfile(userId);
  }

  private async resolveRoles(
    client: PoolClient,
    roleIds?: string[],
  ): Promise<RoleRow[]> {
    const ids = [...new Set(roleIds ?? [])];
    if (!ids.length) {
      const defaultRole = await client.query<RoleRow>(
        "SELECT id, name FROM roles WHERE name = 'admin'",
      );
      if (!defaultRole.rows[0])
        throw new Error('Default "admin" role is missing');
      return [defaultRole.rows[0]];
    }

    const result = await client.query<RoleRow>(
      'SELECT id, name FROM roles WHERE id = ANY($1::uuid[])',
      [ids],
    );
    if (result.rowCount !== ids.length) {
      throw new BadRequestException('One or more role IDs do not exist');
    }
    return result.rows;
  }

  private async insertUserRoles(
    client: PoolClient,
    userId: string,
    roles: RoleRow[],
  ): Promise<void> {
    for (const role of roles) {
      await client.query(
        'INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)',
        [userId, role.id],
      );
    }
  }
}
