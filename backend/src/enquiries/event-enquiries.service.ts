import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { QueryResultRow } from 'pg';
import { toIsoDate, toIsoTimestamp } from '../common/utils/dates';
import { createReference } from '../common/utils/reference';
import { DatabaseService } from '../database/database.service';
import { MailService } from '../mail/mail.service';
import { eventEnquiryReceivedTemplate } from '../mail/templates';
import {
  CreateEventEnquiryDto,
  ListEventEnquiriesQueryDto,
} from './dto/event-enquiry.dto';

interface EnquiryRow extends QueryResultRow {
  id: string;
  reference: string;
  event_type: string;
  date: Date | string;
  guests: number;
  organisation: string | null;
  name: string;
  phone: string;
  email: string;
  notes: string | null;
  status: string;
  created_at: Date;
  updated_at: Date;
}

function mapEnquiry(row: EnquiryRow) {
  return {
    id: row.id,
    reference: row.reference,
    eventType: row.event_type,
    date: toIsoDate(row.date),
    guests: row.guests,
    organisation: row.organisation ?? undefined,
    name: row.name,
    phone: row.phone,
    email: row.email,
    notes: row.notes ?? undefined,
    status: row.status,
    createdAt: toIsoTimestamp(row.created_at),
    updatedAt: toIsoTimestamp(row.updated_at),
  };
}

@Injectable()
export class EventEnquiriesService {
  private readonly logger = new Logger(EventEnquiriesService.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly mail: MailService,
  ) {}

  async create(dto: CreateEventEnquiryDto) {
    const reference = createReference('EV');
    const result = await this.db.query<EnquiryRow>(
      `INSERT INTO event_enquiries
         (reference, event_type, date, guests, organisation, name, phone, email, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        reference,
        dto.eventType.trim(),
        dto.date,
        dto.guests,
        dto.organisation?.trim() || null,
        dto.name.trim(),
        dto.phone.trim(),
        dto.email.trim().toLowerCase(),
        dto.notes?.trim() || null,
      ],
    );
    const enquiry = result.rows[0];
    try {
      await this.mail.sendTemplate(
        eventEnquiryReceivedTemplate,
        {
          name: enquiry.name,
          reference: enquiry.reference,
          eventType: enquiry.event_type,
          date: dto.date,
          guests: enquiry.guests,
          organisation: enquiry.organisation,
          notes: enquiry.notes,
        },
        { to: enquiry.email, tags: ['enquiries'] },
      );
    } catch (error) {
      this.logger.error(
        `Failed to send event enquiry email for ${enquiry.reference}: ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
      );
    }

    return { ok: true, reference: enquiry.reference };
  }

  async list(query: ListEventEnquiriesQueryDto) {
    const conditions: string[] = [];
    const params: unknown[] = [];
    if (query.status) {
      params.push(query.status);
      conditions.push(`status = $${params.length}`);
    }
    if (query.search?.trim()) {
      params.push(`%${query.search.trim()}%`);
      conditions.push(
        `(reference ILIKE $${params.length} OR name ILIKE $${params.length} OR email ILIKE $${params.length} OR event_type ILIKE $${params.length})`,
      );
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const limit = query.limit ?? 50;
    const offset = query.offset ?? 0;
    const [count, rows] = await Promise.all([
      this.db.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM event_enquiries ${where}`,
        params,
      ),
      this.db.query<EnquiryRow>(
        `SELECT * FROM event_enquiries ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
    ]);
    return {
      enquiries: rows.rows.map(mapEnquiry),
      total: count.rows[0]?.count ?? 0,
      limit,
      offset,
    };
  }

  async updateStatus(id: string, status: string) {
    const result = await this.db.query<EnquiryRow>(
      `UPDATE event_enquiries SET status = $2, updated_at = NOW()
       WHERE id = $1 RETURNING *`,
      [id, status],
    );
    if (!result.rows[0]) {
      throw new NotFoundException('Event enquiry not found');
    }
    return mapEnquiry(result.rows[0]);
  }
}
