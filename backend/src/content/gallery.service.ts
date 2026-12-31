import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isUniqueViolation } from '../common/utils/pg-error';
import {
  GalleryCategoryRow,
  GalleryRow,
  mapGalleryCategory,
  mapGalleryItem,
  slugify,
} from '../common/utils/rows';
import { DatabaseService } from '../database/database.service';
import {
  CreateGalleryCategoryDto,
  CreateGalleryItemDto,
  UpdateGalleryCategoryDto,
  UpdateGalleryItemDto,
} from './dto/content.dto';

@Injectable()
export class GalleryService {
  constructor(private readonly db: DatabaseService) {}

  async listPublic() {
    const result = await this.db.query<GalleryRow>(
      `SELECT * FROM gallery_items
       WHERE status = 'published'
       ORDER BY pinned DESC, created_at DESC, sort_order ASC, id ASC`,
    );
    return result.rows.map(mapGalleryItem);
  }

  async listAdmin() {
    const result = await this.db.query<GalleryRow>(
      'SELECT * FROM gallery_items ORDER BY pinned DESC, created_at DESC, sort_order ASC, id ASC',
    );
    return result.rows.map(mapGalleryItem);
  }

  async listCategories() {
    const result = await this.db.query<GalleryCategoryRow>(
      'SELECT * FROM gallery_categories ORDER BY sort_order ASC, created_at ASC',
    );
    return result.rows.map(mapGalleryCategory);
  }

  async createCategory(dto: CreateGalleryCategoryDto) {
    const name = dto.name.trim();
    if (!name) throw new BadRequestException('Category name is required.');
    const id = slugify(name, 'category');
    try {
      const result = await this.db.query<GalleryCategoryRow>(
        `INSERT INTO gallery_categories (id, name, sort_order)
         VALUES ($1, $2,
                 COALESCE((SELECT COALESCE(MAX(sort_order), 0) + 1 FROM gallery_categories), 1))
         RETURNING *`,
        [id, name],
      );
      return mapGalleryCategory(result.rows[0]);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          'A gallery category with this name already exists',
        );
      }
      throw error;
    }
  }

  async updateCategory(id: string, dto: UpdateGalleryCategoryDto) {
    const name = dto.name.trim();
    if (!name) throw new BadRequestException('Category name is required.');
    const result = await this.db.query<GalleryCategoryRow>(
      `UPDATE gallery_categories
       SET name = $2, updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, name],
    );
    if (!result.rows[0]) {
      throw new NotFoundException('Gallery category not found');
    }
    return mapGalleryCategory(result.rows[0]);
  }

  async removeCategory(id: string) {
    return this.db.transaction(async (client) => {
      const existing = await client.query(
        'SELECT id FROM gallery_categories WHERE id = $1',
        [id],
      );
      if (!existing.rowCount) {
        throw new NotFoundException('Gallery category not found');
      }

      const replacement = await client.query<{ id: string }>(
        `SELECT id FROM gallery_categories
         WHERE id <> $1
         ORDER BY sort_order ASC, created_at ASC
         LIMIT 1`,
        [id],
      );
      const target = replacement.rows[0];
      if (!target) {
        throw new BadRequestException(
          'At least one gallery category is required.',
        );
      }

      const updated = await client.query(
        `UPDATE gallery_items
         SET category = $2, updated_at = NOW()
         WHERE category = $1`,
        [id, target.id],
      );
      await client.query('DELETE FROM gallery_categories WHERE id = $1', [id]);
      return {
        id,
        deleted: true,
        reassigned: updated.rowCount ?? 0,
        reassignedTo: target.id,
      };
    });
  }

  private async assertCategoryExists(category: string) {
    const result = await this.db.query(
      'SELECT 1 FROM gallery_categories WHERE id = $1',
      [category],
    );
    if (!result.rowCount) {
      throw new BadRequestException('Unknown gallery category');
    }
  }

  async findById(id: string) {
    const result = await this.db.query<GalleryRow>(
      'SELECT * FROM gallery_items WHERE id = $1',
      [id],
    );
    return result.rows[0] ?? null;
  }

  async create(dto: CreateGalleryItemDto) {
    await this.assertCategoryExists(dto.category);
    const id = dto.id
      ? slugify(dto.id, 'gallery')
      : slugify(dto.caption || dto.alt, 'gallery');
    try {
      const result = await this.db.query<GalleryRow>(
        `INSERT INTO gallery_items
           (id, src, alt, caption, category, span, video_src, poster, status, pinned, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
                 COALESCE($11, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM gallery_items)))
         RETURNING *`,
        [
          id,
          dto.src.trim(),
          dto.alt.trim(),
          dto.caption.trim(),
          dto.category,
          dto.span ?? null,
          dto.videoSrc?.trim() || null,
          dto.poster?.trim() || null,
          dto.status ?? 'published',
          dto.pinned ?? false,
          dto.sortOrder ?? null,
        ],
      );
      return mapGalleryItem(result.rows[0]);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          'A gallery item with this slug already exists',
        );
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateGalleryItemDto) {
    const existing = await this.findById(id);
    if (!existing) throw new NotFoundException('Gallery item not found');
    if (dto.category !== undefined) {
      await this.assertCategoryExists(dto.category);
    }
    const result = await this.db.query<GalleryRow>(
      `UPDATE gallery_items SET
         src = $2,
         alt = $3,
         caption = $4,
         category = $5,
         span = $6,
         video_src = $7,
         poster = $8,
         status = $9,
         pinned = $10,
         sort_order = $11,
         updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        id,
        dto.src?.trim() ?? existing.src,
        dto.alt?.trim() ?? existing.alt,
        dto.caption?.trim() ?? existing.caption,
        dto.category ?? existing.category,
        dto.span !== undefined ? (dto.span ?? null) : existing.span,
        dto.videoSrc !== undefined
          ? dto.videoSrc?.trim() || null
          : existing.video_src,
        dto.poster !== undefined ? dto.poster?.trim() || null : existing.poster,
        dto.status ?? existing.status,
        dto.pinned ?? existing.pinned,
        dto.sortOrder ?? existing.sort_order,
      ],
    );
    return mapGalleryItem(result.rows[0]);
  }

  async remove(id: string) {
    const result = await this.db.query(
      'DELETE FROM gallery_items WHERE id = $1 RETURNING id',
      [id],
    );
    if (!result.rowCount) throw new NotFoundException('Gallery item not found');
    return { id, deleted: true };
  }
}
