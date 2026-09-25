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
  const requireRemoteDb = Boolean(
    process.env.RAILWAY_ENVIRONMENT || process.env.RAILWAY_SERVICE_NAME
  );
  const host = process.env.DB_HOST || (requireRemoteDb ? "" : "127.0.0.1");
  const database = process.env.DB_NAME || (requireRemoteDb ? "" : "meetflow_ai");
  if (requireRemoteDb && !host) {
    throw new Error("Missing DB_HOST");
  }
  if (requireRemoteDb && !database) {
    throw new Error("Missing DB_NAME");
  }
  return mysql.createPool({
    host: host || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: env("DB_USER", "root"),
    password: process.env.DB_PASSWORD ?? "",
    database: database || "meetflow_ai",
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: true,
  });
}

function getOrCreatePool(): mysql.Pool {
  if (!globalForDb.meetflowPool) {
    globalForDb.meetflowPool = createPool();
  }
  return globalForDb.meetflowPool;
}

/** Lazy pool so `next build` can import modules without requiring production DB env. */
export const pool = new Proxy({} as mysql.Pool, {
  get(_target, property, receiver) {
    const value = Reflect.get(getOrCreatePool(), property, receiver);
    return typeof value === "function" ? value.bind(getOrCreatePool()) : value;
  },
});

export function getPool(): mysql.Pool {
  return getOrCreatePool();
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
