import { Injectable, NotFoundException } from '@nestjs/common';
import { mapReview, ReviewRow } from '../common/utils/rows';
import { DatabaseService } from '../database/database.service';
import { CreateReviewDto, ListReviewsQueryDto } from './dto/review.dto';

@Injectable()
export class ReviewsService {
  constructor(private readonly db: DatabaseService) {}

  async listPublic() {
    const result = await this.db.query<ReviewRow>(
      `SELECT * FROM reviews
       WHERE status = 'approved'
       ORDER BY created_at DESC`,
    );
    return result.rows.map(mapReview);
  }

  async create(dto: CreateReviewDto) {
    const result = await this.db.query<ReviewRow>(
      `INSERT INTO reviews (name, location, stay, rating, quote, status)
       VALUES ($1, $2, $3, $4, $5, 'approved')
       RETURNING *`,
      [
        dto.name.trim(),
        dto.location?.trim() || null,
        dto.stay?.trim() || null,
        dto.rating,
        dto.quote.trim(),
      ],
    );
    return mapReview(result.rows[0]);
  }

  async listAdmin(query: ListReviewsQueryDto) {
    const params: unknown[] = [];
    let where = '';
    if (query.status) {
      params.push(query.status);
      where = `WHERE status = $${params.length}`;
    }
    const limit = query.limit ?? 50;
    const offset = query.offset ?? 0;
    const [count, rows] = await Promise.all([
      this.db.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM reviews ${where}`,
        params,
      ),
      this.db.query<ReviewRow>(
        `SELECT * FROM reviews ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
    ]);
    return {
      reviews: rows.rows.map(mapReview),
      total: count.rows[0]?.count ?? 0,
      limit,
      offset,
    };
  }

  async updateStatus(id: string, status: ReviewRow['status']) {
    const result = await this.db.query<ReviewRow>(
      `UPDATE reviews SET status = $2, updated_at = NOW()
       WHERE id = $1 RETURNING *`,
      [id, status],
    );
    if (!result.rows[0]) throw new NotFoundException('Review not found');
    return mapReview(result.rows[0]);
  }

  async remove(id: string) {
    const result = await this.db.query(
      'DELETE FROM reviews WHERE id = $1 RETURNING id',
      [id],
    );
    if (!result.rowCount) throw new NotFoundException('Review not found');
    return { id, deleted: true };
  }
}
