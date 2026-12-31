import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PoolClient } from 'pg';
import { depositAmount, stayNights } from '../common/utils/dates';
import { isUniqueViolation } from '../common/utils/pg-error';
import { createReference } from '../common/utils/reference';
import {
  BookingRow,
  mapBooking,
  PackageRow,
  VillaRow,
} from '../common/utils/rows';
import { DatabaseService } from '../database/database.service';
import {
  AvailabilityDto,
  CreateAdminBookingDto,
  CreateReservationDto,
  ListBookingsQueryDto,
  UpdateBookingDto,
} from './dto/booking.dto';

@Injectable()
export class BookingsService {
  constructor(private readonly db: DatabaseService) {}

  async checkAvailability(dto: AvailabilityDto) {
    const nights = stayNights(dto.arrival, dto.departure);
    if (nights < 1) {
      throw new BadRequestException('Departure must be after arrival.');
    }

    const villaResult = await this.db.query<VillaRow>(
      `SELECT * FROM villas WHERE id = $1 AND status = 'published'`,
      [dto.villaId],
    );
    const villa = villaResult.rows[0];
    if (!villa) {
      throw new BadRequestException('Please choose one of our villas.');
    }

    if (dto.guests > villa.sleeps) {
      return {
        available: false,
        reason: `${villa.name} comfortably hosts up to ${villa.sleeps} guests. Choose the Family Villa for larger groups.`,
      };
    }

    const overlap = await this.db.query(
      `SELECT 1 FROM bookings
       WHERE status IN ('pending', 'confirmed')
         AND check_in < $2::date
         AND check_out > $1::date
         AND (villa_id = $3 OR (villa_id IS NULL AND lower(item) = lower($4)))
       LIMIT 1`,
      [dto.arrival, dto.departure, villa.id, villa.name],
    );
    if (overlap.rowCount) {
      return {
        available: false,
        reason: `${villa.name} is already held for some of those dates. Try different dates or another villa.`,
      };
    }

    const total = nights * villa.rate;
    return {
      available: true,
      villa: { id: villa.id, name: villa.name, rate: villa.rate },
      nights,
      total,
      deposit: depositAmount(total),
    };
  }

  async createReservation(dto: CreateReservationDto) {
    const nights = stayNights(dto.arrival, dto.departure);
    if (nights < 1) {
      throw new BadRequestException('Departure must be after arrival.');
    }

    const type = dto.type ?? 'stay';
    let villa: VillaRow | null = null;
    let pkg: PackageRow | null = null;
    let eventId: string | null = null;
    let item = dto.villa?.trim() || dto.package?.trim() || 'General enquiry';
    let amount = 0;

    if (type === 'stay' && dto.villa?.trim()) {
      villa = await this.resolveVilla(dto.villa);
      if (villa) {
        item = villa.name;
        amount = nights * villa.rate;
        if (dto.guests > villa.sleeps) {
          throw new BadRequestException(
            `${villa.name} comfortably hosts up to ${villa.sleeps} guests.`,
          );
        }
        const overlap = await this.db.query(
          `SELECT 1 FROM bookings
           WHERE status IN ('pending', 'confirmed')
             AND check_in < $2::date
             AND check_out > $1::date
             AND (villa_id = $3 OR (villa_id IS NULL AND lower(item) = lower($4)))
           LIMIT 1`,
          [dto.arrival, dto.departure, villa.id, villa.name],
        );
        if (overlap.rowCount) {
          throw new BadRequestException(
            `${villa.name} is already held for some of those dates. Please choose different dates or another villa.`,
          );
        }
      }
    }

    if (type === 'package' && dto.package?.trim()) {
      pkg = await this.resolvePackage(dto.package);
      if (pkg) {
        item = pkg.name;
        amount = pkg.price * (pkg.per_person ? dto.guests : 1);
      }
    }

    if (type === 'event' && dto.interest?.trim()) {
      const eventResult = await this.db.query<{ id: string; title: string }>(
        `SELECT id, title FROM site_events
         WHERE lower(title) = lower($1) OR lower(id) = lower($1)
         LIMIT 1`,
        [dto.interest.trim()],
      );
      if (eventResult.rows[0]) {
        eventId = eventResult.rows[0].id;
        item = eventResult.rows[0].title;
      }
    }

    const reference = createReference('GR');
    const result = await this.db.query<BookingRow>(
      `INSERT INTO bookings
         (reference, guest_name, guest_email, guest_phone, item, type,
          villa_id, package_id, event_id, check_in, check_out, guests,
          amount, deposit, status, interest, notes, source)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 'pending', $15, $16, 'website')
       RETURNING *`,
      [
        reference,
        dto.name.trim(),
        dto.email.trim().toLowerCase(),
        dto.phone?.trim() || null,
        item,
        type,
        villa?.id ?? null,
        pkg?.id ?? null,
        eventId,
        dto.arrival,
        dto.departure,
        dto.guests,
        amount,
        depositAmount(amount),
        dto.interest?.trim() || null,
        dto.notes?.trim() || null,
      ],
    );

    return { ok: true, reference: result.rows[0].reference };
  }

  async list(query: ListBookingsQueryDto) {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (query.status) {
      params.push(query.status);
      conditions.push(`status = $${params.length}`);
    }
    if (query.type) {
      params.push(query.type);
      conditions.push(`type = $${params.length}`);
    }
    if (query.search?.trim()) {
      params.push(`%${query.search.trim()}%`);
      conditions.push(
        `(reference ILIKE $${params.length} OR guest_name ILIKE $${params.length} OR guest_email ILIKE $${params.length} OR item ILIKE $${params.length})`,
      );
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const limit = query.limit ?? 50;
    const offset = query.offset ?? 0;

    const countResult = await this.db.query<{ count: number }>(
      `SELECT COUNT(*)::int AS count FROM bookings ${where}`,
      params,
    );
    const rows = await this.db.query<BookingRow>(
      `SELECT * FROM bookings ${where}
       ORDER BY created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    );

    return {
      bookings: rows.rows.map(mapBooking),
      total: countResult.rows[0]?.count ?? 0,
      limit,
      offset,
    };
  }

  async get(id: string) {
    const result = await this.db.query<BookingRow>(
      'SELECT * FROM bookings WHERE id = $1',
      [id],
    );
    if (!result.rows[0]) throw new NotFoundException('Booking not found');
    return mapBooking(result.rows[0]);
  }

  async createAdmin(dto: CreateAdminBookingDto) {
    if (dto.checkOut < dto.checkIn) {
      throw new BadRequestException('Check-out must be on or after check-in.');
    }
    const reference = createReference('GR');
    try {
      const result = await this.db.query<BookingRow>(
        `INSERT INTO bookings
           (reference, guest_name, guest_email, guest_phone, item, type,
            villa_id, package_id, event_id, check_in, check_out, guests,
            amount, deposit, status, notes, admin_notes, source)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, 'admin')
         RETURNING *`,
        [
          reference,
          dto.guestName.trim(),
          dto.guestEmail.trim().toLowerCase(),
          dto.guestPhone?.trim() || null,
          dto.item.trim(),
          dto.type,
          dto.villaId ?? null,
          dto.packageId ?? null,
          dto.eventId ?? null,
          dto.checkIn,
          dto.checkOut,
          dto.guests,
          dto.amount ?? 0,
          dto.deposit ?? 0,
          dto.status ?? 'pending',
          dto.notes?.trim() || null,
          dto.adminNotes?.trim() || null,
        ],
      );
      return mapBooking(result.rows[0]);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new BadRequestException('Could not generate a unique reference');
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateBookingDto) {
    const existing = await this.get(id);
    const checkIn = dto.checkIn ?? existing.checkIn!;
    const checkOut = dto.checkOut ?? existing.checkOut!;
    if (checkOut < checkIn) {
      throw new BadRequestException('Check-out must be on or after check-in.');
    }

    const result = await this.db.query<BookingRow>(
      `UPDATE bookings SET
         guest_name = $2,
         guest_email = $3,
         guest_phone = $4,
         item = $5,
         type = $6,
         villa_id = $7,
         package_id = $8,
         event_id = $9,
         check_in = $10,
         check_out = $11,
         guests = $12,
         amount = $13,
         deposit = $14,
         status = $15,
         notes = $16,
         admin_notes = $17,
         updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        id,
        dto.guestName?.trim() ?? existing.guestName,
        dto.guestEmail?.trim().toLowerCase() ?? existing.guestEmail,
        dto.guestPhone !== undefined
          ? dto.guestPhone?.trim() || null
          : existing.guestPhone || null,
        dto.item?.trim() ?? existing.item,
        dto.type ?? existing.type,
        dto.villaId !== undefined
          ? dto.villaId || null
          : (existing.villaId ?? null),
        dto.packageId !== undefined
          ? dto.packageId || null
          : (existing.packageId ?? null),
        dto.eventId !== undefined
          ? dto.eventId || null
          : (existing.eventId ?? null),
        checkIn,
        checkOut,
        dto.guests ?? existing.guests,
        dto.amount ?? existing.amount,
        dto.deposit ?? existing.deposit,
        dto.status ?? existing.status,
        dto.notes !== undefined
          ? dto.notes?.trim() || null
          : (existing.notes ?? null),
        dto.adminNotes !== undefined
          ? dto.adminNotes?.trim() || null
          : (existing.adminNotes ?? null),
      ],
    );
    return mapBooking(result.rows[0]);
  }

  async updateStatus(id: string, status: BookingRow['status']) {
    const result = await this.db.query<BookingRow>(
      `UPDATE bookings SET status = $2, updated_at = NOW()
       WHERE id = $1 RETURNING *`,
      [id, status],
    );
    if (!result.rows[0]) throw new NotFoundException('Booking not found');
    return mapBooking(result.rows[0]);
  }

  async dashboardStats() {
    const [stats, trend, mix, recent] = await Promise.all([
      this.db.query<{
        bookings_this_month: number;
        pending: number;
        pending_bookings: number;
        pending_event_enquiries: number;
        active_packages: number;
        published_villas: number;
      }>(
        `SELECT
           (SELECT COUNT(*)::int FROM bookings
            WHERE date_trunc('month', created_at) = date_trunc('month', NOW())) AS bookings_this_month,
           (
             (SELECT COUNT(*)::int FROM bookings WHERE status = 'pending') +
             (SELECT COUNT(*)::int FROM event_enquiries WHERE status = 'pending')
           ) AS pending,
           (SELECT COUNT(*)::int FROM bookings WHERE status = 'pending') AS pending_bookings,
           (SELECT COUNT(*)::int FROM event_enquiries WHERE status = 'pending') AS pending_event_enquiries,
           (SELECT COUNT(*)::int FROM packages WHERE active = TRUE) AS active_packages,
           (SELECT COUNT(*)::int FROM villas WHERE status = 'published') AS published_villas`,
      ),
      this.db.query<{ month: string; bookings: number; enquiries: number }>(
        `SELECT
           to_char(month_start, 'Mon') AS month,
           COALESCE(b.bookings, 0)::int AS bookings,
           COALESCE(e.enquiries, 0)::int AS enquiries
         FROM generate_series(
           date_trunc('month', NOW()) - INTERVAL '5 months',
           date_trunc('month', NOW()),
           INTERVAL '1 month'
         ) AS month_start
         LEFT JOIN (
           SELECT date_trunc('month', created_at) AS m, COUNT(*) AS bookings
           FROM bookings GROUP BY 1
         ) b ON b.m = month_start
         LEFT JOIN (
           SELECT date_trunc('month', created_at) AS m, COUNT(*) AS enquiries
           FROM event_enquiries GROUP BY 1
         ) e ON e.m = month_start
         ORDER BY month_start ASC`,
      ),
      this.db.query<{ type: string; count: number }>(
        `SELECT type, COUNT(*)::int AS count
         FROM bookings GROUP BY type ORDER BY count DESC`,
      ),
      this.db.query<BookingRow>(
        'SELECT * FROM bookings ORDER BY created_at DESC LIMIT 5',
      ),
    ]);

    const row = stats.rows[0];
    return {
      stats: {
        bookingsThisMonth: row?.bookings_this_month ?? 0,
        pendingEnquiries: row?.pending ?? 0,
        pendingBookings: row?.pending_bookings ?? 0,
        pendingEventEnquiries: row?.pending_event_enquiries ?? 0,
        activePackages: row?.active_packages ?? 0,
        publishedVillas: row?.published_villas ?? 0,
      },
      bookingTrend: trend.rows,
      bookingMix: mix.rows.map((item) => ({
        name: item.type,
        value: item.count,
      })),
      recentBookings: recent.rows.map(mapBooking),
    };
  }

  /**
   * Used by the payments flow inside a transaction so the booking and payment
   * records stay consistent.
   */
  async createPaidBooking(
    client: PoolClient,
    input: {
      reference: string;
      villa: VillaRow;
      guestName: string;
      guestEmail: string;
      guestPhone: string;
      arrival: string;
      departure: string;
      guests: number;
      nights: number;
      total: number;
      deposit: number;
      notes?: string;
    },
  ) {
    const result = await client.query<BookingRow>(
      `INSERT INTO bookings
         (reference, guest_name, guest_email, guest_phone, item, type,
          villa_id, check_in, check_out, guests, amount, deposit,
          amount_paid, status, interest, notes, source)
       VALUES ($1, $2, $3, $4, $5, 'stay', $6, $7, $8, $9, $10, $11, $11, 'confirmed', 'stay', $12, 'website-payment')
       RETURNING *`,
      [
        input.reference,
        input.guestName.trim(),
        input.guestEmail.trim().toLowerCase(),
        input.guestPhone.trim(),
        input.villa.name,
        input.villa.id,
        input.arrival,
        input.departure,
        input.guests,
        input.total,
        input.deposit,
        input.notes?.trim() || null,
      ],
    );
    return mapBooking(result.rows[0]);
  }

  private async resolveVilla(value: string): Promise<VillaRow | null> {
    const result = await this.db.query<VillaRow>(
      `SELECT * FROM villas
       WHERE (lower(id) = lower($1) OR lower(name) = lower($1))
         AND status = 'published'
       LIMIT 1`,
      [value.trim()],
    );
    return result.rows[0] ?? null;
  }

  private async resolvePackage(value: string): Promise<PackageRow | null> {
    const result = await this.db.query<PackageRow>(
      `SELECT * FROM packages
       WHERE (lower(id) = lower($1) OR lower(name) = lower($1))
         AND active = TRUE
       LIMIT 1`,
      [value.trim()],
    );
    return result.rows[0] ?? null;
  }
}
