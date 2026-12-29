import { Injectable, NotFoundException } from '@nestjs/common';
import { QueryResultRow } from 'pg';
import { toIsoTimestamp } from '../common/utils/dates';
import { DatabaseService } from '../database/database.service';
import { ListSubscribersQueryDto } from './dto/newsletter.dto';

interface SubscriberRow extends QueryResultRow {
  id: string;
  email: string;
  status: 'active' | 'unsubscribed';
  created_at: Date;
  updated_at: Date;
}

function mapSubscriber(row: SubscriberRow) {
  return {
    id: row.id,
    email: row.email,
    status: row.status,
    createdAt: toIsoTimestamp(row.created_at),
    updatedAt: toIsoTimestamp(row.updated_at),
  };
}

@Injectable()
export class NewsletterService {
  constructor(private readonly db: DatabaseService) {}

  async subscribe(email: string) {
    const normalized = email.trim().toLowerCase();
    await this.db.query(
      `INSERT INTO newsletter_subscribers (email)
       VALUES ($1)
       ON CONFLICT (email) DO UPDATE SET
         status = 'active',
         updated_at = NOW()`,
      [normalized],
    );
    return { ok: true };
  }

  async list(query: ListSubscribersQueryDto) {
    const conditions: string[] = [];
    const params: unknown[] = [];
    if (query.status) {
      params.push(query.status);
      conditions.push(`status = $${params.length}`);
    }
    if (query.search?.trim()) {
      params.push(`%${query.search.trim()}%`);
      conditions.push(`email ILIKE $${params.length}`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const limit = query.limit ?? 100;
    const offset = query.offset ?? 0;
    const [count, rows] = await Promise.all([
      this.db.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM newsletter_subscribers ${where}`,
        params,
      ),
      this.db.query<SubscriberRow>(
        `SELECT * FROM newsletter_subscribers ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
    ]);
    return {
      subscribers: rows.rows.map(mapSubscriber),
      total: count.rows[0]?.count ?? 0,
      limit,
      offset,
    };
  }

  async unsubscribe(id: string) {
    const result = await this.db.query<SubscriberRow>(
      `UPDATE newsletter_subscribers
       SET status = 'unsubscribed', updated_at = NOW()
       WHERE id = $1 RETURNING *`,
      [id],
    );
    if (!result.rows[0]) {
      throw new NotFoundException('Subscriber not found');
    }
    return mapSubscriber(result.rows[0]);
  }

  async remove(id: string) {
    const result = await this.db.query(
      'DELETE FROM newsletter_subscribers WHERE id = $1 RETURNING id',
      [id],
    );
    if (!result.rowCount) {
      throw new NotFoundException('Subscriber not found');
    }
    return { id, deleted: true };
  }
}
