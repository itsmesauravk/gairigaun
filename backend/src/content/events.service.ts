import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isUniqueViolation } from '../common/utils/pg-error';
import { EventRow, mapSiteEvent, slugify } from '../common/utils/rows';
import { DatabaseService } from '../database/database.service';
import { CreateSiteEventDto, UpdateSiteEventDto } from './dto/content.dto';

@Injectable()
export class EventsService {
  constructor(private readonly db: DatabaseService) {}

  async listPublic() {
    const result = await this.db.query<EventRow>(
      `SELECT * FROM site_events
       WHERE status = 'published'
       ORDER BY date ASC, sort_order ASC`,
    );
    return result.rows.map(mapSiteEvent);
  }

  async listAdmin() {
    const result = await this.db.query<EventRow>(
      'SELECT * FROM site_events ORDER BY date ASC, sort_order ASC',
    );
    return result.rows.map(mapSiteEvent);
  }

  async findById(id: string) {
    const result = await this.db.query<EventRow>(
      'SELECT * FROM site_events WHERE id = $1',
      [id],
    );
    return result.rows[0] ?? null;
  }

  async create(dto: CreateSiteEventDto) {
    const id = dto.id ? slugify(dto.id, 'event') : slugify(dto.title, 'event');
    try {
      const result = await this.db.query<EventRow>(
        `INSERT INTO site_events
           (id, date, title, time, category, description, price, image, enquiry_type, status, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
                 COALESCE($11, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM site_events)))
         RETURNING *`,
        [
          id,
          dto.date,
          dto.title.trim(),
          dto.time.trim(),
          dto.category.trim(),
          dto.description.trim(),
          dto.price?.trim() || null,
          dto.image?.trim() ?? '',
          dto.enquiryType.trim(),
          dto.status ?? 'published',
          dto.sortOrder ?? null,
        ],
      );
      return mapSiteEvent(result.rows[0]);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('An event with this slug already exists');
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateSiteEventDto) {
    const existing = await this.findById(id);
    if (!existing) throw new NotFoundException('Event not found');
    const result = await this.db.query<EventRow>(
      `UPDATE site_events SET
         date = $2,
         title = $3,
         time = $4,
         category = $5,
         description = $6,
         price = $7,
         image = $8,
         enquiry_type = $9,
         status = $10,
         sort_order = $11,
         updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        id,
        dto.date ?? existing.date,
        dto.title?.trim() ?? existing.title,
        dto.time?.trim() ?? existing.time,
        dto.category?.trim() ?? existing.category,
        dto.description?.trim() ?? existing.description,
        dto.price !== undefined ? dto.price?.trim() || null : existing.price,
        dto.image?.trim() ?? existing.image,
        dto.enquiryType?.trim() ?? existing.enquiry_type,
        dto.status ?? existing.status,
        dto.sortOrder ?? existing.sort_order,
      ],
    );
    return mapSiteEvent(result.rows[0]);
  }

  async remove(id: string) {
    const result = await this.db.query(
      'DELETE FROM site_events WHERE id = $1 RETURNING id',
      [id],
    );
    if (!result.rowCount) throw new NotFoundException('Event not found');
    return { id, deleted: true };
  }
}
