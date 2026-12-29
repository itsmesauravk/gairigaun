import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool, PoolClient, QueryResult, QueryResultRow, types } from 'pg';

// Return Postgres DATE values as plain YYYY-MM-DD strings. The default parser
// builds a Date at local midnight, which shifts dates by a day when serialized
// to UTC in timezones ahead of UTC (e.g. Asia/Kathmandu).
types.setTypeParser(1082, (value: string) => value);

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly pool: Pool;

  constructor(config: ConfigService) {
    this.pool = new Pool({
      connectionString: config.getOrThrow<string>('DATABASE_URL'),
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
  }

  async onModuleInit(): Promise<void> {
    const result = await this.pool.query<{
      users: string | null;
      roles: string | null;
    }>("SELECT to_regclass('users') AS users, to_regclass('roles') AS roles");
    if (!result.rows[0]?.users || !result.rows[0]?.roles) {
      throw new Error(
        'Database schema is not initialized. Run "pnpm migrate" first.',
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }

  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params: unknown[] = [],
  ): Promise<QueryResult<T>> {
    return this.pool.query<T>(text, params);
  }

  async transaction<T>(
    callback: (client: PoolClient) => Promise<T>,
  ): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await callback(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}
