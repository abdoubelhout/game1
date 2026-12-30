import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

export interface ProductRow {
  id: number;
  name: string;
  sku: string;
  image_url: string | null;
  sort_order: number;
  active: boolean;
}

function toCamel(row: ProductRow) {
  return {
    id: row.id,
    name: row.name,
    sku: row.sku,
    imageUrl: row.image_url,
    sortOrder: row.sort_order,
    active: row.active,
  };
}

@Injectable()
export class ProductsService {
  constructor(private readonly db: DatabaseService) {}

  async listActive() {
    const { rows } = await this.db.query<ProductRow>(
      'SELECT * FROM products WHERE active = true ORDER BY sort_order ASC, id ASC',
    );
    return rows.map(toCamel);
  }

  async listAll() {
    const { rows } = await this.db.query<ProductRow>(
      'SELECT * FROM products ORDER BY sort_order ASC, id ASC',
    );
    return rows.map(toCamel);
  }

  async create(input: { name: string; sku: string; imageUrl?: string }) {
    const { rows: maxRows } = await this.db.query<{ max: number }>(
      'SELECT COALESCE(MAX(sort_order), 0) AS max FROM products',
    );
    const nextOrder = (maxRows[0]?.max || 0) + 1;
    const { rows } = await this.db.query<ProductRow>(
      `INSERT INTO products (name, sku, image_url, sort_order) VALUES ($1, $2, $3, $4) RETURNING *`,
      [input.name, input.sku, input.imageUrl || null, nextOrder],
    );
    return toCamel(rows[0]);
  }

  async update(
    id: number,
    input: { name?: string; sku?: string; imageUrl?: string; active?: boolean; sortOrder?: number },
  ) {
    const fields: string[] = [];
    const values: any[] = [];
    let i = 1;

    if (input.name !== undefined) {
      fields.push(`name = $${i}`);
      values.push(input.name);
      i += 1;
    }
    if (input.sku !== undefined) {
      fields.push(`sku = $${i}`);
      values.push(input.sku);
      i += 1;
    }
    if (input.imageUrl !== undefined) {
      fields.push(`image_url = $${i}`);
      values.push(input.imageUrl);
      i += 1;
    }
    if (input.active !== undefined) {
      fields.push(`active = $${i}`);
      values.push(input.active);
      i += 1;
    }
    if (input.sortOrder !== undefined) {
      fields.push(`sort_order = $${i}`);
      values.push(input.sortOrder);
      i += 1;
    }
    fields.push(`updated_at = now()`);
    values.push(id);

    const { rows } = await this.db.query<ProductRow>(
      `UPDATE products SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`,
      values,
    );
    return rows[0] ? toCamel(rows[0]) : null;
  }

  async remove(id: number) {
    await this.db.query('DELETE FROM products WHERE id = $1', [id]);
    return { ok: true };
  }
}
