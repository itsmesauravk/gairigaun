import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PoolClient } from 'pg';
import { isUniqueViolation } from '../common/utils/pg-error';
import { DatabaseService } from '../database/database.service';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRolePermissionsDto } from './dto/update-role-permissions.dto';

const ROLE_QUERY = `
  SELECT
    r.id,
    r.name,
    r.description,
    r.is_system,
    r.created_at,
    COALESCE(
      json_agg(
        json_build_object('id', p.id, 'key', p.key, 'description', p.description)
        ORDER BY p.key
      ) FILTER (WHERE p.id IS NOT NULL),
      '[]'
    ) AS permissions
  FROM roles r
  LEFT JOIN role_permissions rp ON rp.role_id = r.id
  LEFT JOIN permissions p ON p.id = rp.permission_id
`;

@Injectable()
export class RbacService {
  constructor(private readonly db: DatabaseService) {}

  async listPermissions() {
    const result = await this.db.query(
      'SELECT id, key, description FROM permissions ORDER BY key ASC',
    );
    return result.rows;
  }

  async createPermission(dto: CreatePermissionDto) {
    const id = randomUUID();
    try {
      const result = await this.db.query(
        `INSERT INTO permissions (id, key, description)
         VALUES ($1, $2, $3)
         RETURNING id, key, description`,
        [id, dto.key.trim(), dto.description?.trim() || null],
      );
      return result.rows[0];
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Permission already exists');
      }
      throw error;
    }
  }

  async listRoles() {
    const result = await this.db.query(
      `${ROLE_QUERY}
       GROUP BY r.id
       ORDER BY r.created_at ASC`,
    );
    return result.rows;
  }

  async createRole(dto: CreateRoleDto) {
    const id = randomUUID();
    const permissionIds = [...new Set(dto.permissionIds ?? [])];
    try {
      await this.db.transaction(async (client) => {
        await this.assertPermissionsExist(client, permissionIds);
        await client.query(
          'INSERT INTO roles (id, name, description) VALUES ($1, $2, $3)',
          [id, dto.name.trim(), dto.description?.trim() || null],
        );
        await this.insertRolePermissions(client, id, permissionIds);
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Role already exists');
      }
      throw error;
    }
    return this.getRole(id);
  }

  async updateRolePermissions(roleId: string, dto: UpdateRolePermissionsDto) {
    const permissionIds = [...new Set(dto.permissionIds)];
    await this.db.transaction(async (client) => {
      const roleResult = await client.query(
        'SELECT id FROM roles WHERE id = $1 FOR UPDATE',
        [roleId],
      );
      if (!roleResult.rowCount) throw new NotFoundException('Role not found');
      await this.assertPermissionsExist(client, permissionIds);
      await client.query('DELETE FROM role_permissions WHERE role_id = $1', [
        roleId,
      ]);
      await this.insertRolePermissions(client, roleId, permissionIds);
    });
    return this.getRole(roleId);
  }

  private async getRole(roleId: string) {
    const result = await this.db.query(
      `${ROLE_QUERY}
       WHERE r.id = $1
       GROUP BY r.id`,
      [roleId],
    );
    if (!result.rows[0]) throw new NotFoundException('Role not found');
    return result.rows[0];
  }

  private async assertPermissionsExist(
    client: PoolClient,
    permissionIds: string[],
  ): Promise<void> {
    if (!permissionIds.length) return;
    const result = await client.query<{ id: string }>(
      'SELECT id FROM permissions WHERE id = ANY($1::uuid[])',
      [permissionIds],
    );
    if (result.rowCount !== permissionIds.length) {
      throw new BadRequestException('One or more permission IDs do not exist');
    }
  }

  private async insertRolePermissions(
    client: PoolClient,
    roleId: string,
    permissionIds: string[],
  ): Promise<void> {
    for (const permissionId of permissionIds) {
      await client.query(
        'INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2)',
        [roleId, permissionId],
      );
    }
  }
}
