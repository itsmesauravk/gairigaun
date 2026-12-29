import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PoolClient } from 'pg';
import { isUniqueViolation } from '../common/utils/pg-error';
import { mapPackage, PackageRow, slugify } from '../common/utils/rows';
import { DatabaseService } from '../database/database.service';
import {
  CreatePackageDto,
  PackageItemDto,
  UpdatePackageDto,
  UpdatePackagesDto,
} from './dto/package.dto';

@Injectable()
export class PackagesService {
  constructor(private readonly db: DatabaseService) {}

  async listPublic() {
    const result = await this.db.query<PackageRow>(
      `SELECT * FROM packages
       WHERE active = TRUE
       ORDER BY sort_order ASC, name ASC`,
    );
    return result.rows.map(mapPackage);
  }

  async listAdmin() {
    const result = await this.db.query<PackageRow>(
      `SELECT * FROM packages
       ORDER BY sort_order ASC, name ASC`,
    );
    return result.rows.map(mapPackage);
  }

  async findById(id: string) {
    const result = await this.db.query<PackageRow>(
      'SELECT * FROM packages WHERE id = $1',
      [id],
    );
    return result.rows[0] ?? null;
  }

  async getAdmin(id: string) {
    const row = await this.findById(id);
    if (!row) throw new NotFoundException('Package not found');
    return mapPackage(row);
  }

  async create(dto: CreatePackageDto) {
    const id = dto.id
      ? slugify(dto.id, 'package')
      : slugify(dto.name, 'package');
    try {
      const result = await this.db.query<PackageRow>(
        `INSERT INTO packages
           (id, name, price, unit, per_person, description, inclusions, image, badge, active, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10,
                 (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM packages))
         RETURNING *`,
        [
          id,
          dto.name.trim(),
          dto.price,
          dto.unit.trim(),
          dto.perPerson,
          dto.description.trim(),
          JSON.stringify(
            (dto.inclusions ?? []).map((item) => item.trim()).filter(Boolean),
          ),
          dto.image?.trim() ?? '',
          dto.badge?.trim() || null,
          dto.active ?? true,
        ],
      );
      return mapPackage(result.rows[0]);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('A package with this slug already exists');
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdatePackageDto) {
    const existing = await this.findById(id);
    if (!existing) throw new NotFoundException('Package not found');

    const result = await this.db.query<PackageRow>(
      `UPDATE packages SET
         name = $2,
         price = $3,
         unit = $4,
         per_person = $5,
         description = $6,
         inclusions = $7::jsonb,
         image = $8,
         badge = $9,
         active = $10,
         updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        id,
        dto.name?.trim() ?? existing.name,
        dto.price ?? existing.price,
        dto.unit?.trim() ?? existing.unit,
        dto.perPerson ?? existing.per_person,
        dto.description?.trim() ?? existing.description,
        JSON.stringify(dto.inclusions ?? existing.inclusions ?? []),
        dto.image?.trim() ?? existing.image,
        dto.badge !== undefined ? dto.badge?.trim() || null : existing.badge,
        dto.active ?? existing.active,
      ],
    );
    return mapPackage(result.rows[0]);
  }

  async replaceAll(dto: UpdatePackagesDto) {
    const packages = await this.db.transaction(async (client) => {
      const ids = dto.packages.map((pkg) => slugify(pkg.id, 'package'));
      for (let index = 0; index < dto.packages.length; index++) {
        const pkg = dto.packages[index];
        await this.upsertItem(client, ids[index], pkg, index + 1);
      }
      await client.query(
        'DELETE FROM packages WHERE NOT (id = ANY($1::text[]))',
        [ids],
      );
      const result = await client.query<PackageRow>(
        'SELECT * FROM packages ORDER BY sort_order ASC, name ASC',
      );
      return result.rows.map(mapPackage);
    });
    return packages;
  }

  async remove(id: string) {
    const result = await this.db.query(
      'DELETE FROM packages WHERE id = $1 RETURNING id',
      [id],
    );
    if (!result.rowCount) throw new NotFoundException('Package not found');
    return { id, deleted: true };
  }

  private async upsertItem(
    client: PoolClient,
    id: string,
    pkg: PackageItemDto,
    sortOrder: number,
  ) {
    const inclusions = (pkg.inclusions ?? [])
      .map((item) => item.trim())
      .filter(Boolean);
    await client.query(
      `INSERT INTO packages
         (id, name, price, unit, per_person, description, inclusions, image, badge, active, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11)
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name,
         price = EXCLUDED.price,
         unit = EXCLUDED.unit,
         per_person = EXCLUDED.per_person,
         description = EXCLUDED.description,
         inclusions = EXCLUDED.inclusions,
         image = EXCLUDED.image,
         badge = EXCLUDED.badge,
         active = EXCLUDED.active,
         sort_order = EXCLUDED.sort_order,
         updated_at = NOW()`,
      [
        id,
        pkg.name.trim(),
        pkg.price,
        pkg.unit.trim(),
        pkg.perPerson,
        pkg.description.trim(),
        JSON.stringify(inclusions),
        pkg.image?.trim() ?? '',
        pkg.badge?.trim() || null,
        pkg.active ?? true,
        sortOrder,
      ],
    );
  }
}
