import { Pool, types, type PoolClient, type QueryResultRow } from "pg";

// Neon returns NUMERIC/INT8 as strings by default. The app types (and all the
// money/date formatters) expect plain numbers, so normalise them here once.
types.setTypeParser(1700, (value) => (value === null ? null : Number(value))); // numeric
types.setTypeParser(20, (value) => (value === null ? null : Number(value))); // int8 / bigint
// Dates and timestamps stay as the ISO-ish strings the rest of the app expects
// (the shape the previous client returned), not JS Date objects.
types.setTypeParser(1082, (value) => value); // date
types.setTypeParser(1114, (value) => value); // timestamp
types.setTypeParser(1184, (value) => value); // timestamptz

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
  allowExitOnIdle: true,
});

/** Run any SQL and return the resulting rows. */
export async function query<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params?: unknown[],
): Promise<T[]> {
  const client = await pool.connect();
  try {
    const { rows } = await client.query<T>(sql, params ?? []);
    return rows;
  } finally {
    client.release();
  }
}

/** Alias for `query`; reads better for INSERT/UPDATE … RETURNING statements. */
export async function exec<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params?: unknown[],
): Promise<T[]> {
  return query<T>(sql, params);
}

/** Run a callback with a connected client. Useful for manual transactions. */
export async function withClient<T>(
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    return await fn(client);
  } finally {
    client.release();
  }
}

export type RunQuery = <R extends QueryResultRow = QueryResultRow>(
  sql: string,
  params?: unknown[],
) => Promise<R[]>;

/**
 * Run statements inside a transaction with `app.current_user_id` set for the
 * duration. The audit triggers and the admin guard read that setting, so
 * writes made through the app are attributed to the signed-in profile.
 */
export async function withActor<T>(
  userId: string | null,
  fn: (run: RunQuery) => Promise<T>,
): Promise<T> {
  return withClient(async (client) => {
    await client.query("BEGIN");
    try {
      if (userId) {
        await client.query("SELECT set_config('app.current_user_id', $1, true)", [
          userId,
        ]);
      }

      const run: RunQuery = async <R extends QueryResultRow = QueryResultRow>(
        sql: string,
        params?: unknown[],
      ) => {
        const { rows } = await client.query<R>(sql, params ?? []);
        return rows;
      };

      const result = await fn(run);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    }
  });
}
