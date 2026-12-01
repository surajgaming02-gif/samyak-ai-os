import {createApi} from './server.mjs';
import {createPostgresRepository} from './postgres-repository.mjs';
import {validateEnvironment} from '../../packages/security/environment.mjs';

const config = validateEnvironment(process.env);
const databaseUrl = process.env.DATABASE_URL;
const secret = process.env.SESSION_SECRET;
let pool;
let server;
let stopping = false;

async function shutdown(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  const deadline = setTimeout(() => process.exit(1), 10000);
  deadline.unref();
  try {
    if (server?.listening) {
      await new Promise((resolve, reject) => {
        server.close(error => error ? reject(error) : resolve());
      });
    }
    if (pool) await pool.end();
    process.exitCode = exitCode;
  } catch {
    process.exitCode = 1;
  } finally {
    clearTimeout(deadline);
  }
}

try {
  if (databaseUrl || secret) {
    if (!databaseUrl || !secret || secret.length < 32) {
      throw new Error('Incomplete database configuration');
    }
    const url = new URL(databaseUrl);
    if (!['postgres:', 'postgresql:'].includes(url.protocol)) {
      throw new Error('Invalid database protocol');
    }
    const {Pool} = await import('pg');
    pool = new Pool({
      connectionString: databaseUrl,
      max: 10,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30000,
      statement_timeout: 10000,
      idle_in_transaction_session_timeout: 15000
    });
    pool.on('error', () => console.error('Idle database connection failed'));
    const {rows} = await pool.query(
      'SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user'
    );
    if (!rows.length || rows[0].rolsuper || rows[0].rolbypassrls) {
      throw new Error('Unsafe database role');
    }
  }
  server = createApi(pool ? {repository: createPostgresRepository(pool), secret} : {});
  server.requestTimeout = 15000;
  server.headersTimeout = 10000;
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(config.port, '0.0.0.0', resolve);
  });
  console.log('API listening on port ' + config.port);
  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.once(signal, () => void shutdown());
  }
} catch {
  console.error('API startup failed; verify runtime configuration and database permissions');
  await shutdown(1);
}
