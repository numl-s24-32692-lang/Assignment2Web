const { Pool } = require('pg');

let poolConfig;
if (process.env.DATABASE_URL) {
  poolConfig = { connectionString: process.env.DATABASE_URL };
} else {
  const { DB_HOST, DB_NAME, DB_USER } = process.env;
  const port = Number(process.env.DB_PORT || 5432);

  if (!DB_HOST || !DB_NAME || !DB_USER) {
    throw new Error('Set DATABASE_URL or configure DB_HOST, DB_NAME, and DB_USER.');
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DB_PORT must be a valid port number.');
  }

  poolConfig = {
    host: DB_HOST,
    port,
    database: DB_NAME,
    user: DB_USER,
    password: process.env.DB_PASSWORD
  };
}

const pool = new Pool(poolConfig);

pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL pool error:', error);
});

module.exports = pool;
