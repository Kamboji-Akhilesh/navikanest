import pg from 'pg';

// dates stay as 'YYYY-MM-DD' text so a delivery date never shifts with the timezone
pg.types.setTypeParser(1082, (v) => v);

const pool = (globalThis.__pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL }));
// without this, a database restart would crash the process
if (!pool.listenerCount('error')) pool.on('error', (e) => console.error('database connection lost', e.message));
export const q = async (text, params) => (await pool.query(text, params)).rows;

export async function tx(work) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    const result = await work(async (text, params) => (await client.query(text, params)).rows);
    await client.query('commit');
    return result;
  } catch (e) {
    await client.query('rollback');
    throw e;
  } finally {
    client.release();
  }
}

export const end = () => pool.end();
