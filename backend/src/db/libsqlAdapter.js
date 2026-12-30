import { createClient } from '@libsql/client';
import { config } from '../config/env.js';

let clientInstance = null;

/**
 * Returns a @libsql/client adapter configured from environment variables:
 * - Remote Turso when TURSO_DATABASE_URL is set
 * - Local SQLite file: URL otherwise (dev / tests)
 * Never silently falls back to an empty in-memory DB if the configured URL fails.
 */
export function getLibsqlClient(customUrl = null) {
  if (clientInstance && !customUrl) return clientInstance;

  const isProd = process.env.NODE_ENV === 'production';
  if (!customUrl && isProd) {
    if (!config.tursoDatabaseUrl || !config.tursoAuthToken) {
      throw new Error(
        'Production requires TURSO_DATABASE_URL and TURSO_AUTH_TOKEN. Refusing to fall back to local SQLite.'
      );
    }
  }

  const url =
    customUrl ||
    config.tursoDatabaseUrl ||
    `file:${config.databasePath.replace(/\\/g, '/')}`;

  const options = { url };
  if (!customUrl && config.tursoDatabaseUrl && config.tursoAuthToken) {
    options.authToken = config.tursoAuthToken;
  }

  const client = createClient(options);
  if (!customUrl) clientInstance = client;
  return client;
}

export async function verifyDatabaseConnection(client = getLibsqlClient()) {
  const res = await client.execute('SELECT 1 AS connection_test');
  return res.rows[0]?.connection_test === 1;
}

export async function queryOne(sql, args = [], client = getLibsqlClient()) {
  const res = await client.execute({ sql, args });
  return res.rows[0] || null;
}

export async function queryAll(sql, args = [], client = getLibsqlClient()) {
  const res = await client.execute({ sql, args });
  return res.rows;
}

export async function executeSql(sql, args = [], client = getLibsqlClient()) {
  return client.execute({ sql, args });
}

export async function withTransaction(fn, client = getLibsqlClient()) {
  const tx = await client.transaction('write');
  try {
    const result = await fn(tx);
    await tx.commit();
    return result;
  } catch (err) {
    await tx.rollback();
    throw err;
  }
}

export async function closeLibsqlClient() {
  if (clientInstance) {
    clientInstance.close();
    clientInstance = null;
  }
}
