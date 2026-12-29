import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isUniqueViolation } from '../common/utils/pg-error';
import { JournalRow, mapJournalPost, slugify } from '../common/utils/rows';
import { DatabaseService } from '../database/database.service';
import { CreateJournalPostDto, UpdateJournalPostDto } from './dto/content.dto';

@Injectable()
export class JournalService {
  constructor(private readonly db: DatabaseService) {}

  async listPublic() {
    const result = await this.db.query<JournalRow>(
      `SELECT * FROM journal_posts
       WHERE status = 'published'
       ORDER BY date DESC, sort_order ASC`,
    );
    return result.rows.map(mapJournalPost);
  }

  async getPublic(id: string) {
    const result = await this.db.query<JournalRow>(
      `SELECT * FROM journal_posts
       WHERE id = $1 AND status = 'published'`,
      [id],
    );
    if (!result.rows[0]) throw new NotFoundException('Journal post not found');
    return mapJournalPost(result.rows[0]);
  }

  async listAdmin() {
    const result = await this.db.query<JournalRow>(
      'SELECT * FROM journal_posts ORDER BY date DESC, sort_order ASC',
    );
    return result.rows.map(mapJournalPost);
  }

  async findById(id: string) {
    const result = await this.db.query<JournalRow>(
      'SELECT * FROM journal_posts WHERE id = $1',
      [id],
    );
    return result.rows[0] ?? null;
  }

  async create(dto: CreateJournalPostDto) {
    const id = dto.id ? slugify(dto.id, 'post') : slugify(dto.title, 'post');
    try {
      const result = await this.db.query<JournalRow>(
        `INSERT INTO journal_posts
           (id, title, excerpt, category, date, read_time, image, body, status, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10)
         RETURNING *`,
        [
          id,
          dto.title.trim(),
          dto.excerpt.trim(),
          dto.category.trim(),
          dto.date,
          dto.readTime.trim(),
          dto.image?.trim() ?? '',
          JSON.stringify(dto.body ?? []),
          dto.status ?? 'draft',
          dto.sortOrder ?? 0,
        ],
      );
      return mapJournalPost(result.rows[0]);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          'A journal post with this slug already exists',
        );
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateJournalPostDto) {
    const existing = await this.findById(id);
    if (!existing) throw new NotFoundException('Journal post not found');
    const result = await this.db.query<JournalRow>(
      `UPDATE journal_posts SET
         title = $2,
         excerpt = $3,
         category = $4,
         date = $5,
         read_time = $6,
         image = $7,
         body = $8::jsonb,
         status = $9,
         sort_order = $10,
         updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        id,
        dto.title?.trim() ?? existing.title,
        dto.excerpt?.trim() ?? existing.excerpt,
        dto.category?.trim() ?? existing.category,
        dto.date ?? existing.date,
        dto.readTime?.trim() ?? existing.read_time,
        dto.image?.trim() ?? existing.image,
        JSON.stringify(dto.body ?? existing.body ?? []),
        dto.status ?? existing.status,
        dto.sortOrder ?? existing.sort_order,
      ],
    );
    return mapJournalPost(result.rows[0]);
  }

  async remove(id: string) {
    const result = await this.db.query(
      'DELETE FROM journal_posts WHERE id = $1 RETURNING id',
      [id],
    );
    if (!result.rowCount) throw new NotFoundException('Journal post not found');
    return { id, deleted: true };
  }
}
