import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PoolClient } from 'pg';
import { depositAmount, stayNights, toIsoDate } from '../common/utils/dates';
import { isUniqueViolation } from '../common/utils/pg-error';
import { createReference } from '../common/utils/reference';
import {
  BookingRow,
  mapBooking,
  PackageRow,
  VillaRow,
} from '../common/utils/rows';
import { DatabaseService } from '../database/database.service';
import { MailService } from '../mail/mail.service';
import { bookingReceivedTemplate } from '../mail/templates';
import {
  AvailabilityDto,
  CreateAdminBookingDto,
  CreateReservationDto,
  ListBookingsQueryDto,
  UpdateBookingDto,
} from './dto/booking.dto';

type QueryRunner = {
  query: (
    text: string,
    params?: unknown[],
  ) => Promise<{ rowCount: number | null }>;
};

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly mail: MailService,
  ) {}

  async checkAvailability(dto: AvailabilityDto) {
    const nights = stayNights(dto.arrival, dto.departure);
    if (nights < 1) {
      throw new BadRequestException('Departure must be after arrival.');
    }
    const today = await this.today();
    if (dto.arrival < today) {
      throw new BadRequestException(
        'Check-in date cannot be in the past. Please choose a new date.',
      );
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

    const overlap = await this.findOverlap(this.db, {
      villaId: villa.id,
      villaName: villa.name,
      arrival: dto.arrival,
      departure: dto.departure,
    });
    if (overlap) {
      return {
        available: false,
        reason: `${villa.name} is already booked for some of those dates. Try different dates or another villa.`,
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
    // A pending booking request is allowed even when other requests exist for
    // the same dates. It is rejected only when those dates are already
    // confirmed by a booking.
    const nights = stayNights(dto.arrival, dto.departure);
    if (nights < 1) {
      throw new BadRequestException('Departure must be after arrival.');
    }
    const today = await this.today();
    if (dto.arrival < today) {
      throw new BadRequestException(
        'Check-in date cannot be in the past. Please choose a new date.',
      );
    }

    const type = dto.type ?? 'stay';
    // A stay request holds dates only when the guest asks for a booking.
    // Enquiries, packages and general requests never hold dates.
    const intent: 'booking' | 'enquiry' =
      type === 'stay' ? (dto.intent ?? 'enquiry') : 'enquiry';

    let villa: VillaRow | null = null;
    let pkg: PackageRow | null = null;
    let eventId: string | null = null;
    let item = dto.villa?.trim() || dto.package?.trim() || 'General enquiry';
    let amount = 0;

    if (type === 'stay') {
      if (!dto.villa?.trim()) {
        throw new BadRequestException(
          'Please choose a villa for your stay.',
        );
      }
      villa = await this.resolveVilla(dto.villa);
      if (!villa) {
        throw new BadRequestException(
          'We could not find that villa. Please choose one of our villas.',
        );
      }
      item = villa.name;
      amount = nights * villa.rate;
      if (dto.guests > villa.sleeps) {
        throw new BadRequestException(
          `${villa.name} comfortably hosts up to ${villa.sleeps} guests.`,
        );
      }
    }

    if (type === 'package') {
      if (!dto.package?.trim()) {
        throw new BadRequestException(
          'Please choose a package for your enquiry.',
        );
      }
      pkg = await this.resolvePackage(dto.package);
      if (!pkg) {
        throw new BadRequestException(
          'We could not find that package. Please choose one of our packages.',
        );
      }
      item = pkg.name;
      amount = pkg.price * (pkg.per_person ? dto.guests : 1);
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
    // Only a real booking asks for an advance. An enquiry has no deposit.
    const deposit = intent === 'booking' ? depositAmount(amount) : 0;

    const booking = await this.db.transaction(async (client) => {
      if (intent === 'booking' && villa) {
        // Lock the villa row so two booking requests for the same dates cannot
        // both pass the overlap check at the same time.
        await client.query(
          'SELECT id FROM villas WHERE id = $1 FOR UPDATE',
          [villa.id],
        );
        const overlap = await this.findOverlap(client as unknown as QueryRunner, {
          villaId: villa.id,
          villaName: villa.name,
          arrival: dto.arrival,
          departure: dto.departure,
        });
        if (overlap) {
          throw new ConflictException(
            `${villa.name} is already booked for some of those dates. Please choose different dates or another villa.`,
          );
        }
      }

      const result = await client.query<BookingRow>(
        `INSERT INTO bookings
           (reference, guest_name, guest_email, guest_phone, item, type, intent,
            villa_id, package_id, event_id, check_in, check_out, guests,
            amount, deposit, status, interest, notes, source)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, 'pending', $16, $17, 'website')
         RETURNING *`,
        [
          reference,
          dto.name.trim(),
          dto.email.trim().toLowerCase(),
          dto.phone?.trim() || null,
          item,
          type,
          intent,
          villa?.id ?? null,
          pkg?.id ?? null,
          eventId,
          dto.arrival,
          dto.departure,
          dto.guests,
          amount,
          deposit,
          dto.interest?.trim() || null,
          dto.notes?.trim() || null,
        ],
      );
      return result.rows[0];
    });

    try {
      await this.mail.sendTemplate(
        bookingReceivedTemplate,
        {
          guestName: booking.guest_name,
          reference: booking.reference,
          item: booking.item,
          type: booking.type,
          intent: booking.intent,
          checkIn: dto.arrival,
          checkOut: dto.departure,
          guests: booking.guests,
          amount,
          deposit,
          notes: booking.notes,
        },
        { to: booking.guest_email, tags: [intent === 'booking' ? 'bookings' : 'enquiries'] },
      );
    } catch (error) {
      this.logger.error(
        `Failed to send ${intent} email for ${booking.reference}: ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
      );
    }

    return { ok: true, reference: booking.reference, intent };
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
    const status = dto.status ?? 'pending';
    const reference = createReference('GR');
    try {
      const created = await this.db.transaction(async (client) => {
        const holdsStay = status === 'confirmed' && dto.type === 'stay' && dto.villaId;
        if (holdsStay && dto.villaId) {
          await client.query(
            'SELECT id FROM villas WHERE id = $1 FOR UPDATE',
            [dto.villaId],
          );
          const overlap = await this.findOverlap(
            client as unknown as QueryRunner,
            {
              villaId: dto.villaId,
              villaName: dto.item.trim(),
              arrival: dto.checkIn,
              departure: dto.checkOut,
            },
          );
          if (overlap) {
            throw new ConflictException(
              `${dto.item.trim()} is already booked for some of those dates. Choose different dates or another villa.`,
            );
          }
        }

        const result = await client.query<BookingRow>(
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
            status,
            dto.notes?.trim() || null,
            dto.adminNotes?.trim() || null,
          ],
        );
        const booking = result.rows[0];
        if (holdsStay && dto.villaId) {
          await this.rejectOverlappingPending(
            client as unknown as QueryRunner,
            {
              villaId: dto.villaId,
              villaName: dto.item.trim(),
              arrival: dto.checkIn,
              departure: dto.checkOut,
              excludeId: booking.id,
              reference: booking.reference,
            },
          );
        }
        return booking;
      });
      return mapBooking(created);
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

    const finalStatus = dto.status ?? existing.status;
    const finalType = dto.type ?? existing.type;
    const finalVillaId =
      dto.villaId !== undefined ? dto.villaId || null : (existing.villaId ?? null);
    const finalItem = dto.item?.trim() ?? existing.item;
    // Only confirmed stays hold dates. Pending requests and enquiries never
    // block another booking.
    const holdsDates = finalStatus === 'confirmed';
    if (finalType === 'stay' && finalVillaId && holdsDates) {
      const overlap = await this.findOverlap(this.db, {
        villaId: finalVillaId,
        villaName: finalItem,
        arrival: checkIn,
        departure: checkOut,
        excludeId: id,
      });
      if (overlap) {
        throw new ConflictException(
          `${finalItem} is already booked for some of those dates. Choose different dates or another villa.`,
        );
      }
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
         intent = CASE
           WHEN $15 = 'confirmed' AND $6 = 'stay' THEN 'booking'
           ELSE intent
         END,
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
    const updated = result.rows[0];
    if (holdsDates && finalType === 'stay' && finalVillaId) {
      await this.rejectOverlappingPending(this.db, {
        villaId: finalVillaId,
        villaName: finalItem,
        arrival: checkIn,
        departure: checkOut,
        excludeId: id,
        reference: updated.reference,
      });
    }
    return mapBooking(updated);
  }

  async updateStatus(id: string, status: BookingRow['status']) {
    const found = await this.db.query<BookingRow>(
      'SELECT * FROM bookings WHERE id = $1',
      [id],
    );
    const booking = found.rows[0];
    if (!booking) throw new NotFoundException('Booking not found');

    return this.db.transaction(async (client) => {
      if (
        status === 'confirmed' &&
        booking.type === 'stay' &&
        booking.villa_id
      ) {
        await client.query(
          'SELECT id FROM villas WHERE id = $1 FOR UPDATE',
          [booking.villa_id],
        );
        const overlap = await this.findOverlap(client as unknown as QueryRunner, {
          villaId: booking.villa_id,
          villaName: booking.item,
          arrival: toIsoDate(booking.check_in) ?? '',
          departure: toIsoDate(booking.check_out) ?? '',
          excludeId: booking.id,
        });
        if (overlap) {
          throw new ConflictException(
            `${booking.item} is already booked for some of those dates. Cancel or change the conflicting booking first.`,
          );
        }
      }

      const result = await client.query<BookingRow>(
        `UPDATE bookings
         SET status = $2,
             intent = CASE
               WHEN $2 = 'confirmed' AND type = 'stay' THEN 'booking'
               ELSE intent
             END,
             updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [id, status],
      );
      if (!result.rows[0]) throw new NotFoundException('Booking not found');

      // This booking now holds the dates. Reject every other pending request
      // for the same villa with overlapping dates.
      if (status === 'confirmed' && booking.type === 'stay' && booking.villa_id) {
        await this.rejectOverlappingPending(client as unknown as QueryRunner, {
          villaId: booking.villa_id,
          villaName: booking.item,
          arrival: toIsoDate(booking.check_in) ?? '',
          departure: toIsoDate(booking.check_out) ?? '',
          excludeId: booking.id,
          reference: booking.reference,
        });
      }
      return mapBooking(result.rows[0]);
    });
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

  private async today(): Promise<string> {
    const result = await this.db.query<{ today: string }>(
      'SELECT CURRENT_DATE::text AS today',
    );
    return result.rows[0]?.today ?? new Date().toISOString().slice(0, 10);
  }

  /**
   * True when a confirmed stay already holds these dates for the villa.
   * Pending requests, enquiries, cancelled, completed and rejected rows never
   * block.
   */
  private async findOverlap(
    executor: QueryRunner,
    input: {
      villaId: string;
      villaName: string;
      arrival: string;
      departure: string;
      excludeId?: string;
    },
  ): Promise<boolean> {
    const params: unknown[] = [
      input.arrival,
      input.departure,
      input.villaId,
      input.villaName,
    ];
    let exclude = '';
    if (input.excludeId) {
      params.push(input.excludeId);
      exclude = ` AND id <> $${params.length}`;
    }
    const result = await executor.query(
      `SELECT 1 FROM bookings
       WHERE intent = 'booking'
         AND status = 'confirmed'
         AND type = 'stay'
         AND check_in < $2::date
         AND check_out > $1::date
         AND (villa_id = $3 OR (villa_id IS NULL AND lower(item) = lower($4)))${exclude}
       LIMIT 1`,
      params,
    );
    return Boolean(result.rowCount);
  }

  /**
   * Reject other pending booking requests for the same villa with overlapping
   * dates after one request is confirmed.
   */
  private async rejectOverlappingPending(
    executor: QueryRunner,
    input: {
      villaId: string;
      villaName: string;
      arrival: string;
      departure: string;
      excludeId: string;
      reference: string;
    },
  ): Promise<void> {
    await executor.query(
      `UPDATE bookings
       SET status = 'rejected',
           admin_notes = CASE
             WHEN admin_notes IS NULL OR admin_notes = '' THEN $5
             ELSE admin_notes || E'\n' || $5
           END,
           updated_at = NOW()
       WHERE intent = 'booking'
         AND status = 'pending'
         AND type = 'stay'
         AND id <> $1
         AND check_in < $3::date
         AND check_out > $2::date
         AND (villa_id = $4 OR (villa_id IS NULL AND lower(item) = lower($6)))`,
      [
        input.excludeId,
        input.arrival,
        input.departure,
        input.villaId,
        `Rejected automatically: dates were confirmed by booking ${input.reference}.`,
        input.villaName,
      ],
    );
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
