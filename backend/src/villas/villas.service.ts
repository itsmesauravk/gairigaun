import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isUniqueViolation } from '../common/utils/pg-error';
import { mapVilla, slugify, VillaRow } from '../common/utils/rows';
import { DatabaseService } from '../database/database.service';
import { CreateVillaDto, UpdateVillaDto } from './dto/villa.dto';

@Injectable()
export class VillasService {
  constructor(private readonly db: DatabaseService) {}

  async listPublic() {
    const result = await this.db.query<VillaRow>(
      `SELECT * FROM villas
       WHERE status = 'published'
       ORDER BY sort_order ASC, name ASC`,
    );
    return result.rows.map(mapVilla);
  }

  async getPublic(id: string) {
    const result = await this.db.query<VillaRow>(
      `SELECT * FROM villas WHERE id = $1 AND status = 'published'`,
      [id],
    );
    if (!result.rows[0]) throw new NotFoundException('Villa not found');
    return mapVilla(result.rows[0]);
  }

  async listAdmin(status?: string) {
    const params: unknown[] = [];
    let where = '';
    if (status === 'published' || status === 'draft') {
      params.push(status);
      where = 'WHERE status = $1';
    }
    const result = await this.db.query<VillaRow>(
      `SELECT * FROM villas ${where}
       ORDER BY sort_order ASC, name ASC`,
      params,
    );
    return result.rows.map(mapVilla);
  }

  async getPublicOrAdmin(id: string) {
    const villa = await this.findById(id);
    if (!villa) throw new NotFoundException('Villa not found');
    return mapVilla(villa);
  }

  async findById(id: string) {
    const result = await this.db.query<VillaRow>(
      'SELECT * FROM villas WHERE id = $1',
      [id],
    );
    return result.rows[0] ?? null;
  }

  async create(dto: CreateVillaDto) {
    const id = dto.id ? slugify(dto.id, 'villa') : slugify(dto.name, 'villa');
    try {
      const result = await this.db.query<VillaRow>(
        `INSERT INTO villas
           (id, name, tagline, description, details, rate, sleeps, image, badge, status, sort_order)
         VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9, $10,
                 COALESCE($11, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM villas)))
         RETURNING *`,
        [
          id,
          dto.name.trim(),
          dto.tagline.trim(),
          dto.description?.trim() ?? '',
          JSON.stringify(dto.details ?? []),
          dto.rate,
          dto.sleeps,
          dto.image?.trim() ?? '',
          dto.badge?.trim() || null,
          dto.status ?? 'draft',
          dto.sortOrder ?? null,
        ],
      );
      return mapVilla(result.rows[0]);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('A villa with this slug already exists');
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateVillaDto) {
    const existing = await this.findById(id);
    if (!existing) throw new NotFoundException('Villa not found');

    const result = await this.db.query<VillaRow>(
      `UPDATE villas SET
         name = $2,
         tagline = $3,
         description = $4,
         details = $5::jsonb,
         rate = $6,
         sleeps = $7,
         image = $8,
         badge = $9,
         status = $10,
         sort_order = $11,
         updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        id,
        dto.name?.trim() ?? existing.name,
        dto.tagline?.trim() ?? existing.tagline,
        dto.description?.trim() ?? existing.description,
        JSON.stringify(dto.details ?? existing.details ?? []),
        dto.rate ?? existing.rate,
        dto.sleeps ?? existing.sleeps,
        dto.image?.trim() ?? existing.image,
        dto.badge !== undefined ? dto.badge?.trim() || null : existing.badge,
        dto.status ?? existing.status,
        dto.sortOrder ?? existing.sort_order,
      ],
    );
    return mapVilla(result.rows[0]);
  }

  async remove(id: string) {
    const result = await this.db.query(
      'DELETE FROM villas WHERE id = $1 RETURNING id',
      [id],
    );
    if (!result.rowCount) throw new NotFoundException('Villa not found');
    return { id, deleted: true };
  }
}
