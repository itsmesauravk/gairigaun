import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { QueryResultRow } from 'pg';
import {
  depositAmount,
  stayNights,
  toIsoDate,
  toIsoTimestamp,
} from '../common/utils/dates';
import { createReference } from '../common/utils/reference';
import { VillaRow } from '../common/utils/rows';
import { BookingsService } from '../bookings/bookings.service';
import { DatabaseService } from '../database/database.service';
import { MailService } from '../mail/mail.service';
import { bookingConfirmedTemplate } from '../mail/templates';
import { CreatePaymentDto, ListPaymentsQueryDto } from './dto/payment.dto';

interface PaymentRow extends QueryResultRow {
  id: string;
  reference: string;
  booking_id: string | null;
  villa_id: string | null;
  villa_name: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  arrival: Date | string;
  departure: Date | string;
  guests: number;
  nights: number;
  total: number;
  deposit: number;
  method: 'card' | 'esewa' | 'khalti';
  payment_detail: string;
  notes: string | null;
  status: string;
  paid_at: Date;
  created_at: Date;
}

function mapPayment(row: PaymentRow) {
  return {
    id: row.id,
    reference: row.reference,
    bookingId: row.booking_id ?? undefined,
    villaId: row.villa_id ?? undefined,
    villa: row.villa_name,
    name: row.guest_name,
    email: row.guest_email,
    phone: row.guest_phone,
    arrival: toIsoDate(row.arrival),
    departure: toIsoDate(row.departure),
    guests: row.guests,
    nights: row.nights,
    total: row.total,
    deposit: row.deposit,
    method: row.method,
    paymentDetail: row.payment_detail,
    notes: row.notes ?? undefined,
    status: row.status,
    paidAt: toIsoTimestamp(row.paid_at),
    createdAt: toIsoTimestamp(row.created_at),
  };
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly bookings: BookingsService,
    private readonly mail: MailService,
  ) {}

  async create(dto: CreatePaymentDto) {
    const nights = stayNights(dto.arrival, dto.departure);
    if (nights < 1) {
      throw new BadRequestException('Departure must be after arrival.');
    }
    const todayResult = await this.db.query<{ today: string }>(
      'SELECT CURRENT_DATE::text AS today',
    );
    const today = todayResult.rows[0]?.today ?? new Date().toISOString().slice(0, 10);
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
      throw new BadRequestException(
        `${villa.name} comfortably hosts up to ${villa.sleeps} guests.`,
      );
    }

    const total = nights * villa.rate;
    const deposit = depositAmount(total);
    const reference = createReference('PAY');
    const email = dto.email.trim().toLowerCase();

    const { booking, payment } = await this.db.transaction(async (client) => {
      // Lock the villa row so two payments for the same dates cannot both pass.
      await client.query('SELECT id FROM villas WHERE id = $1 FOR UPDATE', [
        villa.id,
      ]);
      // Only a confirmed booking holds dates. Other pending requests do not
      // block this payment.
      const overlap = await client.query(
        `SELECT 1 FROM bookings
         WHERE intent = 'booking'
           AND status = 'confirmed'
           AND type = 'stay'
           AND check_in < $2::date
           AND check_out > $1::date
           AND (villa_id = $3 OR (villa_id IS NULL AND lower(item) = lower($4)))
         LIMIT 1`,
        [dto.arrival, dto.departure, villa.id, villa.name],
      );
      if (overlap.rowCount) {
        throw new ConflictException(
          `${villa.name} is already booked for some of those dates. Please choose different dates or another villa.`,
        );
      }

      const booking = await this.bookings.createPaidBooking(client, {
        reference,
        villa,
        guestName: dto.name,
        guestEmail: email,
        guestPhone: dto.phone,
        arrival: dto.arrival,
        departure: dto.departure,
        guests: dto.guests,
        nights,
        total,
        deposit,
        notes: dto.notes,
      });

      // This stay is now confirmed. Reject other pending requests that overlap.
      await client.query(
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
          booking.id,
          dto.arrival,
          dto.departure,
          villa.id,
          `Rejected automatically: dates were confirmed by booking ${booking.reference}.`,
          villa.name,
        ],
      );

      const paymentResult = await client.query<PaymentRow>(
        `INSERT INTO payments
           (reference, booking_id, villa_id, villa_name, guest_name, guest_email,
            guest_phone, arrival, departure, guests, nights, total, deposit,
            method, payment_detail, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
         RETURNING *`,
        [
          reference,
          booking.id,
          villa.id,
          villa.name,
          dto.name.trim(),
          email,
          dto.phone.trim(),
          dto.arrival,
          dto.departure,
          dto.guests,
          nights,
          total,
          deposit,
          dto.method,
          dto.paymentDetail.trim(),
          dto.notes?.trim() || null,
        ],
      );
      return { booking, payment: paymentResult.rows[0] };
    });

    const receipt = {
      reference: payment.reference,
      villa: payment.villa_name,
      villaId: payment.villa_id,
      arrival: toIsoDate(payment.arrival),
      departure: toIsoDate(payment.departure),
      guests: payment.guests,
      nights: payment.nights,
      total: payment.total,
      deposit: payment.deposit,
      method: payment.method,
      paymentDetail: payment.payment_detail,
      paidAt: toIsoTimestamp(payment.paid_at),
    };

    try {
      await this.mail.sendTemplate(
        bookingConfirmedTemplate,
        {
          guestName: booking.guestName,
          reference: booking.reference,
          item: payment.villa_name,
          checkIn: receipt.arrival ?? dto.arrival,
          checkOut: receipt.departure ?? dto.departure,
          guests: payment.guests,
          nights: payment.nights,
          total: payment.total,
          amountPaid: booking.amountPaid,
          method: payment.method,
          paidAt: receipt.paidAt ?? new Date().toISOString(),
          notes: payment.notes,
        },
        { to: payment.guest_email, tags: ['bookings', 'payments'] },
      );
    } catch (error) {
      this.logger.error(
        `Failed to send booking confirmation email for ${booking.reference}: ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
      );
    }

    return {
      ok: true,
      reference: booking.reference,
      receipt,
    };
  }

  async list(query: ListPaymentsQueryDto) {
    const params: unknown[] = [];
    let where = '';
    if (query.search?.trim()) {
      params.push(`%${query.search.trim()}%`);
      where = `WHERE reference ILIKE $1 OR guest_name ILIKE $1 OR guest_email ILIKE $1 OR villa_name ILIKE $1`;
    }
    const limit = query.limit ?? 50;
    const offset = query.offset ?? 0;
    const [count, rows] = await Promise.all([
      this.db.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM payments ${where}`,
        params,
      ),
      this.db.query<PaymentRow>(
        `SELECT * FROM payments ${where}
         ORDER BY paid_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
    ]);
    return {
      payments: rows.rows.map(mapPayment),
      total: count.rows[0]?.count ?? 0,
      limit,
      offset,
    };
  }
}
