import pg from 'pg';
const { Pool } = pg;

const globalForSupabase = global;

let pool = globalForSupabase.supabasePool;

function normalizeConnectionString(raw) {
  if (!raw) return raw;
  // Supabase Transaction Pooler (port 6543) is required for serverless/Vercel to avoid
  // Session Mode (port 5432) connection exhaustion and timeouts.
  if (raw.includes('pooler.supabase.com:5432')) {
    return raw.replace('pooler.supabase.com:5432', 'pooler.supabase.com:6543');
  }
  return raw;
}

export function getSupabasePool() {
  if (!pool) {
    const connectionString = normalizeConnectionString(process.env.DATABASE_URL);
    if (!connectionString) {
      return null;
    }

    pool = new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
      max: process.env.VERCEL ? 2 : 5,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 8000,
    });

    pool.on('error', (err) => {
      console.warn('Supabase PostgreSQL idle client warning:', err.message);
    });

    if (process.env.NODE_ENV !== 'production') {
      globalForSupabase.supabasePool = pool;
    }
  }
  return pool;
}

/**
 * Execute parameterized SQL query directly on Supabase PostgreSQL.
 */
export async function supabaseQuery(text, params = []) {
  const p = getSupabasePool();
  if (!p) {
    throw new Error('Supabase DATABASE_URL not configured');
  }
  return p.query(text, params);
}

/**
 * Health check to verify direct Supabase PostgreSQL connectivity.
 */
export async function isSupabaseAvailable() {
  try {
    const p = getSupabasePool();
    if (!p) return false;
    const res = await p.query('SELECT 1 as ping');
    return res.rows?.[0]?.ping === 1;
  } catch (err) {
    return false;
  }
}

export default {
  getSupabasePool,
  supabaseQuery,
  isSupabaseAvailable,
};
