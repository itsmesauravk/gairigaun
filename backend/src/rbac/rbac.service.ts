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
import { UpdateRoleDto } from './dto/update-role.dto';
import {
  getCatalogPermission,
  isCatalogPermission,
  PERMISSION_CATALOG,
} from './permissions.catalog';

const ROLE_QUERY = `
  SELECT
    r.id,
    r.name,
    r.description,
    r.is_system AS "isSystem",
    r.created_at AS "createdAt",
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

  listPermissionCatalog() {
    return PERMISSION_CATALOG;
  }

  async createPermission(dto: CreatePermissionDto) {
    const key = dto.key.trim();
    if (!isCatalogPermission(key)) {
      throw new BadRequestException(
        `"${key}" is not a supported permission. Choose a permission key from the catalog so it is enforced by the backend and admin UI.`,
      );
    }
    const catalogEntry = getCatalogPermission(key);
    const id = randomUUID();
    try {
      const result = await this.db.query(
        `INSERT INTO permissions (id, key, description)
         VALUES ($1, $2, $3)
         RETURNING id, key, description`,
        [id, key, dto.description?.trim() || catalogEntry?.description || null],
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

  async updateRole(roleId: string, dto: UpdateRoleDto) {
    try {
      await this.db.transaction(async (client) => {
        const roleResult = await client.query<{
          id: string;
          name: string;
          description: string | null;
          is_system: boolean;
        }>(
          'SELECT id, name, description, is_system FROM roles WHERE id = $1 FOR UPDATE',
          [roleId],
        );
        const role = roleResult.rows[0];
        if (!role) throw new NotFoundException('Role not found');

        const nextName = dto.name !== undefined ? dto.name.trim() : role.name;
        if (nextName !== role.name && role.is_system) {
          throw new BadRequestException(
            'System roles cannot be renamed. Create a custom role instead.',
          );
        }

        if (dto.name !== undefined || dto.description !== undefined) {
          await client.query(
            'UPDATE roles SET name = $2, description = $3 WHERE id = $1',
            [
              roleId,
              nextName,
              dto.description !== undefined
                ? dto.description.trim() || null
                : role.description,
            ],
          );
        }

        if (dto.permissionIds !== undefined) {
          const permissionIds = [...new Set(dto.permissionIds)];
          await this.assertPermissionsExist(client, permissionIds);
          await client.query(
            'DELETE FROM role_permissions WHERE role_id = $1',
            [roleId],
          );
          await this.insertRolePermissions(client, roleId, permissionIds);
        }
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('A role with this name already exists');
      }
      throw error;
    }
    return this.getRole(roleId);
  }

  async updateRolePermissions(roleId: string, dto: UpdateRolePermissionsDto) {
    return this.updateRole(roleId, { permissionIds: dto.permissionIds });
  }

  async deleteRole(roleId: string) {
    return this.db.transaction(async (client) => {
      const roleResult = await client.query<{
        id: string;
        name: string;
        is_system: boolean;
      }>('SELECT id, name, is_system FROM roles WHERE id = $1 FOR UPDATE', [
        roleId,
      ]);
      const role = roleResult.rows[0];
      if (!role) throw new NotFoundException('Role not found');
      if (role.is_system) {
        throw new BadRequestException(
          `"${role.name}" is a system role and cannot be deleted.`,
        );
      }

      const assigned = await client.query<{ count: number }>(
        'SELECT COUNT(*)::int AS count FROM user_roles WHERE role_id = $1',
        [roleId],
      );
      const memberCount = assigned.rows[0]?.count ?? 0;
      if (memberCount > 0) {
        throw new BadRequestException(
          `Cannot delete "${role.name}" because it is assigned to ${memberCount} user${memberCount === 1 ? '' : 's'}. Unassign the role first.`,
        );
      }

      await client.query('DELETE FROM roles WHERE id = $1', [roleId]);
      return { id: roleId, deleted: true };
    });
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
