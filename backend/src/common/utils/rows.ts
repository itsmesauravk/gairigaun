import { QueryResultRow } from 'pg';
import { toIsoDate, toIsoTimestamp } from './dates';

export interface VillaRow extends QueryResultRow {
  id: string;
  name: string;
  tagline: string;
  description: string;
  details: string[];
  rate: number;
  sleeps: number;
  image: string;
  badge: string | null;
  status: 'published' | 'draft';
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

export function mapVilla(row: VillaRow) {
  return {
    id: row.id,
    name: row.name,
    tagline: row.tagline,
    description: row.description,
    details: row.details ?? [],
    rate: row.rate,
    sleeps: row.sleeps,
    image: row.image,
    badge: row.badge ?? undefined,
    status: row.status,
    sortOrder: row.sort_order,
    createdAt: toIsoTimestamp(row.created_at),
    updatedAt: toIsoTimestamp(row.updated_at),
  };
}

export interface PackageRow extends QueryResultRow {
  id: string;
  name: string;
  price: number;
  unit: string;
  per_person: boolean;
  description: string;
  inclusions: string[];
  image: string;
  badge: string | null;
  active: boolean;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

export function mapPackage(row: PackageRow) {
  return {
    id: row.id,
    name: row.name,
    price: row.price,
    unit: row.unit,
    perPerson: row.per_person,
    description: row.description,
    inclusions: row.inclusions ?? [],
    image: row.image,
    badge: row.badge ?? undefined,
    active: row.active,
    sortOrder: row.sort_order,
    createdAt: toIsoTimestamp(row.created_at),
    updatedAt: toIsoTimestamp(row.updated_at),
  };
}

export interface BookingRow extends QueryResultRow {
  id: string;
  reference: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string | null;
  item: string;
  type: 'stay' | 'package' | 'event' | 'general';
  intent: 'booking' | 'enquiry';
  villa_id: string | null;
  package_id: string | null;
  event_id: string | null;
  check_in: Date | string;
  check_out: Date | string;
  guests: number;
  amount: number;
  deposit: number;
  amount_paid: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'rejected';
  interest: string | null;
  notes: string | null;
  admin_notes: string | null;
  source: string;
  created_at: Date;
  updated_at: Date;
}

export function mapBooking(row: BookingRow) {
  return {
    id: row.id,
    reference: row.reference,
    guestName: row.guest_name,
    guestEmail: row.guest_email,
    guestPhone: row.guest_phone ?? '',
    item: row.item,
    type: row.type,
    intent: row.intent ?? 'booking',
    villaId: row.villa_id ?? undefined,
    packageId: row.package_id ?? undefined,
    eventId: row.event_id ?? undefined,
    checkIn: toIsoDate(row.check_in),
    checkOut: toIsoDate(row.check_out),
    guests: row.guests,
    amount: row.amount,
    deposit: row.deposit,
    amountPaid: row.amount_paid,
    status: row.status,
    interest: row.interest ?? undefined,
    notes: row.notes ?? undefined,
    adminNotes: row.admin_notes ?? undefined,
    source: row.source,
    createdAt: toIsoTimestamp(row.created_at),
    updatedAt: toIsoTimestamp(row.updated_at),
  };
}

export interface EventRow extends QueryResultRow {
  id: string;
  date: Date | string;
  title: string;
  time: string;
  category: string;
  description: string;
  price: string | null;
  image: string;
  enquiry_type: string;
  status: 'published' | 'draft';
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

export function mapSiteEvent(row: EventRow) {
  return {
    id: row.id,
    date: toIsoDate(row.date),
    title: row.title,
    time: row.time,
    category: row.category,
    description: row.description,
    price: row.price ?? undefined,
    image: row.image,
    enquiryType: row.enquiry_type,
    status: row.status,
    sortOrder: row.sort_order,
    createdAt: toIsoTimestamp(row.created_at),
    updatedAt: toIsoTimestamp(row.updated_at),
  };
}

export interface GalleryCategoryRow extends QueryResultRow {
  id: string;
  name: string;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

export function mapGalleryCategory(row: GalleryCategoryRow) {
  return {
    id: row.id,
    name: row.name,
    sortOrder: row.sort_order,
    createdAt: toIsoTimestamp(row.created_at),
    updatedAt: toIsoTimestamp(row.updated_at),
  };
}

export interface GalleryRow extends QueryResultRow {
  id: string;
  src: string;
  alt: string;
  caption: string;
  category: string;
  span: 'wide' | 'tall' | null;
  video_src: string | null;
  poster: string | null;
  status: 'published' | 'draft';
  pinned: boolean;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

export function mapGalleryItem(row: GalleryRow) {
  return {
    id: row.id,
    src: row.src,
    alt: row.alt,
    caption: row.caption,
    category: row.category,
    span: row.span ?? undefined,
    videoSrc: row.video_src ?? undefined,
    poster: row.poster ?? undefined,
    status: row.status,
    pinned: row.pinned ?? false,
    sortOrder: row.sort_order,
    createdAt: toIsoTimestamp(row.created_at),
    updatedAt: toIsoTimestamp(row.updated_at),
  };
}

export interface JournalRow extends QueryResultRow {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  date: Date | string;
  read_time: string;
  image: string;
  body: string[];
  status: 'published' | 'draft';
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

export function mapJournalPost(row: JournalRow) {
  return {
    id: row.id,
    title: row.title,
    excerpt: row.excerpt,
    category: row.category,
    date: toIsoDate(row.date),
    readTime: row.read_time,
    image: row.image,
    body: row.body ?? [],
    status: row.status,
    sortOrder: row.sort_order,
    createdAt: toIsoTimestamp(row.created_at),
    updatedAt: toIsoTimestamp(row.updated_at),
  };
}

export interface ReviewRow extends QueryResultRow {
  id: string;
  name: string;
  location: string | null;
  stay: string | null;
  rating: number;
  quote: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: Date;
  updated_at: Date;
}

export function mapReview(row: ReviewRow) {
  return {
    id: row.id,
    name: row.name,
    location: row.location ?? undefined,
    stay: row.stay ?? undefined,
    rating: row.rating,
    quote: row.quote,
    status: row.status,
    createdAt: toIsoTimestamp(row.created_at),
    updatedAt: toIsoTimestamp(row.updated_at),
  };
}

export function slugify(value: string, fallback = 'item'): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || fallback
  );
}
