import mysql from "mysql2/promise";

function env(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing ${name} in .env.local`);
  }
  return value;
}

const globalForDb = globalThis as unknown as {
  meetflowPool?: mysql.Pool;
};

function createPool(): mysql.Pool {
  return mysql.createPool({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: env("DB_USER", "root"),
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME || "meetflow_ai",
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: true,
  });
}

export const pool = globalForDb.meetflowPool ?? createPool();
globalForDb.meetflowPool = pool;

export function getPool(): mysql.Pool {
  return pool;
}

export type Queryable = mysql.Pool | mysql.PoolConnection;

export async function withTransaction<T>(
  fn: (conn: mysql.PoolConnection) => Promise<T>
): Promise<T> {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
