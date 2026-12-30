import { Logger } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { DatabaseService } from './database.service';

const logger = new Logger('Migrations');

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS admin_users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(64) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  primary_color VARCHAR(16) NOT NULL DEFAULT '#6538D4',
  primary_deep_color VARCHAR(16) NOT NULL DEFAULT '#382078',
  primary_container_color VARCHAR(16) NOT NULL DEFAULT '#EFE9FF',
  surface_low_color VARCHAR(16) NOT NULL DEFAULT '#F6F9FF',
  surface_container_color VARCHAR(16) NOT NULL DEFAULT '#EAF3FF',
  danger_color VARCHAR(16) NOT NULL DEFAULT '#BA1A1A',
  ink_color VARCHAR(16) NOT NULL DEFAULT '#171827',
  logo_text VARCHAR(32) NOT NULL DEFAULT 'Vektor',
  logo_url TEXT,
  memorize_seconds INTEGER NOT NULL DEFAULT 10,
  round_seconds INTEGER NOT NULL DEFAULT 30,
  matches_to_win INTEGER NOT NULL DEFAULT 8,
  grid_size VARCHAR(8) NOT NULL DEFAULT '3x4',
  card_back_mode VARCHAR(8) NOT NULL DEFAULT 'color',
  card_back_image_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT settings_singleton CHECK (id = 1)
);

-- Added after the initial release — keeps older databases (created before
-- these columns existed) up to date without wiping their data.
ALTER TABLE settings ADD COLUMN IF NOT EXISTS grid_size VARCHAR(8) NOT NULL DEFAULT '3x4';
ALTER TABLE settings ADD COLUMN IF NOT EXISTS card_back_mode VARCHAR(8) NOT NULL DEFAULT 'color';
ALTER TABLE settings ADD COLUMN IF NOT EXISTS card_back_image_url TEXT;

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(64) NOT NULL,
  sku VARCHAR(32) NOT NULL,
  image_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS game_sessions (
  id SERIAL PRIMARY KEY,
  outcome VARCHAR(8) NOT NULL CHECK (outcome IN ('win', 'lose')),
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0,
  matched_pairs INTEGER NOT NULL DEFAULT 0,
  total_pairs INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_game_sessions_created_at ON game_sessions (created_at);
`;

const DEFAULT_PRODUCTS: Array<{ name: string; sku: string; image_url: string; sort_order: number }> = [
  { name: 'Chrono S4', sku: 'CP-02', image_url: '/images/chrono-s4.jpg', sort_order: 1 },
  { name: 'Aura 360', sku: 'AA-04', image_url: '/images/aura-360.jpg', sort_order: 2 },
  { name: 'Glide 8K', sku: 'VK-03', image_url: '/images/glide-8k.jpg', sort_order: 3 },
  { name: 'ANC Pro', sku: 'VK-01', image_url: '/images/anc-pro.jpg', sort_order: 4 },
  { name: 'Ambient', sku: 'AA-08', image_url: '/images/ambient.jpg', sort_order: 5 },
  { name: 'Tactile75', sku: 'VK-05', image_url: '/images/tactile75.jpg', sort_order: 6 },
  { name: 'AirBuds 3', sku: 'VK-06', image_url: '/images/airbuds-3.jpg', sort_order: 7 },
  { name: 'VoltGaN', sku: 'VK-07', image_url: '/images/voltgan.jpg', sort_order: 8 },
];

export async function runMigrations(db: DatabaseService): Promise<void> {
  await db.query(SCHEMA_SQL);

  await db.query(
    `INSERT INTO settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING`,
  );

  const { rows: productCount } = await db.query<{ count: string }>(
    'SELECT COUNT(*)::text AS count FROM products',
  );
  if (Number(productCount[0].count) === 0) {
    for (const p of DEFAULT_PRODUCTS) {
      await db.query(
        `INSERT INTO products (name, sku, image_url, sort_order) VALUES ($1, $2, $3, $4)`,
        [p.name, p.sku, p.image_url, p.sort_order],
      );
    }
    logger.log(`Seeded ${DEFAULT_PRODUCTS.length} default products`);
  }

  const { rows: adminCount } = await db.query<{ count: string }>(
    'SELECT COUNT(*)::text AS count FROM admin_users',
  );
  if (Number(adminCount[0].count) === 0) {
    const username = process.env.DEFAULT_ADMIN_USERNAME || 'admin';
    const password = process.env.DEFAULT_ADMIN_PASSWORD || 'admin123';
    const hash = await bcrypt.hash(password, 10);
    await db.query(
      `INSERT INTO admin_users (username, password_hash) VALUES ($1, $2)`,
      [username, hash],
    );
    logger.warn(
      `Seeded default admin user "${username}" with the password from DEFAULT_ADMIN_PASSWORD. Change it from the admin panel.`,
    );
  }
}
