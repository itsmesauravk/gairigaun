#!/usr/bin/env node
import { randomBytes, randomUUID, scrypt as scryptCallback } from 'node:crypto';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { config } from 'dotenv';
import pg from 'pg';
import {
  seedEvents,
  seedGallery,
  seedJournal,
  seedPackages,
  seedReviews,
  seedSettings,
  seedVillas,
} from './seed-data.mjs';

const { Client } = pg;
const scrypt = promisify(scryptCallback);
const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const envFile = join(rootDir, '.env');

if (existsSync(envFile)) {
  config({ path: envFile, quiet: true });
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}

const DEFAULT_EMAIL = 'shinchannahara4ku@gmail.com';
const DEFAULT_PASSWORD = 'SuperAdmin123!';
const DEFAULT_NAME = 'Super Admin';

const email = (process.env.SEED_SUPER_ADMIN_EMAIL ?? DEFAULT_EMAIL)
  .trim()
  .toLowerCase();
const password = process.env.SEED_SUPER_ADMIN_PASSWORD ?? DEFAULT_PASSWORD;
const displayName =
  (process.env.SEED_SUPER_ADMIN_NAME ?? DEFAULT_NAME).trim() || DEFAULT_NAME;

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('SEED_SUPER_ADMIN_EMAIL must be a valid email address');
  process.exit(1);
}
if (password.length < 8) {
  console.error('SEED_SUPER_ADMIN_PASSWORD must be at least 8 characters');
  process.exit(1);
}
if (process.env.NODE_ENV === 'production' && !process.env.SEED_SUPER_ADMIN_PASSWORD) {
  console.error('SEED_SUPER_ADMIN_PASSWORD is required in production');
  process.exit(1);
}
if (!process.env.SEED_SUPER_ADMIN_PASSWORD) {
  console.warn(
    'Using the default seed password. Set SEED_SUPER_ADMIN_PASSWORD before production.',
  );
}

async function hashPassword(value) {
  const salt = randomBytes(16).toString('hex');
  const derived = await scrypt(value, salt, 64);
  return `${salt}:${derived.toString('hex')}`;
}

const client = new Client({ connectionString: databaseUrl });

async function main() {
  await client.connect();
  try {
    const schema = await client.query(
      `SELECT
         to_regclass('users') AS users,
         to_regclass('roles') AS roles,
         to_regclass('user_roles') AS user_roles`,
    );
    if (
      !schema.rows[0]?.users ||
      !schema.rows[0]?.roles ||
      !schema.rows[0]?.user_roles
    ) {
      throw new Error(
        'Database schema is not initialized. Run "pnpm migrate" first.',
      );
    }

    await client.query('BEGIN');
    try {
      const roleResult = await client.query(
        "SELECT id FROM roles WHERE name = 'super_admin'",
      );
      const superAdminRole = roleResult.rows[0];
      if (!superAdminRole) {
        throw new Error(
          'The super_admin role is missing. Run "pnpm migrate" first.',
        );
      }

      const existing = await client.query(
        'SELECT id FROM users WHERE email = $1',
        [email],
      );

      if (existing.rows[0]) {
        await client.query(
          `INSERT INTO user_roles (user_id, role_id)
           VALUES ($1, $2)
           ON CONFLICT DO NOTHING`,
          [existing.rows[0].id, superAdminRole.id],
        );
        console.log(`Super admin already exists: ${email} (role ensured)`);
      } else {
        const userId = randomUUID();
        const passwordHash = await hashPassword(password);
        await client.query(
          `INSERT INTO users (id, email, password_hash, display_name)
           VALUES ($1, $2, $3, $4)`,
          [userId, email, passwordHash, displayName],
        );
        await client.query(
          'INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)',
          [userId, superAdminRole.id],
        );
        console.log(`Created super admin: ${email}`);
      }

      await seedDomainContent(client);

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  } finally {
    await client.end();
  }
}

async function seedDomainContent(client) {
  const domainTables = await client.query(
    `SELECT
       to_regclass('villas') AS villas,
       to_regclass('packages') AS packages,
       to_regclass('reviews') AS reviews`,
  );
  if (!domainTables.rows[0]?.villas || !domainTables.rows[0]?.packages) {
    throw new Error(
      'Domain schema is not initialized. Run "pnpm migrate" first.',
    );
  }

  for (const villa of seedVillas) {
    await client.query(
      `INSERT INTO villas
         (id, name, tagline, description, details, rate, sleeps, image, badge, status, sort_order)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (id) DO NOTHING`,
      [
        villa.id,
        villa.name,
        villa.tagline,
        villa.description,
        JSON.stringify(villa.details),
        villa.rate,
        villa.sleeps,
        villa.image,
        villa.badge ?? null,
        villa.status,
        villa.sortOrder,
      ],
    );
  }

  for (const pkg of seedPackages) {
    await client.query(
      `INSERT INTO packages
         (id, name, price, unit, per_person, description, inclusions, image, badge, active, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11)
       ON CONFLICT (id) DO NOTHING`,
      [
        pkg.id,
        pkg.name,
        pkg.price,
        pkg.unit,
        pkg.perPerson,
        pkg.description,
        JSON.stringify(pkg.inclusions),
        pkg.image,
        pkg.badge ?? null,
        pkg.active,
        pkg.sortOrder,
      ],
    );
  }

  for (const event of seedEvents) {
    await client.query(
      `INSERT INTO site_events
         (id, date, title, time, category, description, price, image, enquiry_type, status, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (id) DO NOTHING`,
      [
        event.id,
        event.date,
        event.title,
        event.time,
        event.category,
        event.description,
        event.price ?? null,
        event.image,
        event.enquiryType,
        event.status,
        event.sortOrder,
      ],
    );
  }

  for (const item of seedGallery) {
    await client.query(
      `INSERT INTO gallery_items
         (id, src, alt, caption, category, span, video_src, poster, status, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'published', $9)
       ON CONFLICT (id) DO NOTHING`,
      [
        item.id,
        item.src,
        item.alt,
        item.caption,
        item.category,
        item.span ?? null,
        item.videoSrc ?? null,
        item.poster ?? null,
        item.sortOrder,
      ],
    );
  }

  for (const post of seedJournal) {
    await client.query(
      `INSERT INTO journal_posts
         (id, title, excerpt, category, date, read_time, image, body, status, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10)
       ON CONFLICT (id) DO NOTHING`,
      [
        post.id,
        post.title,
        post.excerpt,
        post.category,
        post.date,
        post.readTime,
        post.image,
        JSON.stringify(post.body),
        post.status,
        post.sortOrder,
      ],
    );
  }

  for (const review of seedReviews) {
    await client.query(
      `INSERT INTO reviews
         (id, name, location, stay, rating, quote, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'approved')
       ON CONFLICT (id) DO NOTHING`,
      [
        review.id,
        review.name,
        review.location ?? null,
        review.stay ?? null,
        review.rating,
        review.quote,
      ],
    );
  }

  for (const setting of seedSettings) {
    await client.query(
      `INSERT INTO site_settings (key, value)
       VALUES ($1, $2::jsonb)
       ON CONFLICT (key) DO NOTHING`,
      [setting.key, JSON.stringify(setting.value)],
    );
  }

  console.log('Default site content ensured (villas, packages, events, gallery, journal, reviews, settings).');
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
