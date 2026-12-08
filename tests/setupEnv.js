require('dotenv').config();

process.env.NODE_ENV = 'test';

const testDatabaseName = process.env.TEST_DB_NAME || 'ecommerce_test';

if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
} else if (process.env.DATABASE_URL) {
  const testDatabaseUrl = new URL(process.env.DATABASE_URL);
  testDatabaseUrl.pathname = `/${encodeURIComponent(testDatabaseName)}`;
  process.env.DATABASE_URL = testDatabaseUrl.toString();
} else {
  process.env.DB_HOST = process.env.DB_HOST || 'localhost';
  process.env.DB_PORT = process.env.DB_PORT || '5432';
  process.env.DB_USER = process.env.DB_USER || 'postgres';
  process.env.DB_PASSWORD = process.env.DB_PASSWORD || '5432';
  process.env.DB_NAME = testDatabaseName;
}

if (
  process.env.DATABASE_URL &&
  !process.env.DATABASE_URL.startsWith('postgres://') &&
  !process.env.DATABASE_URL.startsWith('postgresql://')
) {
  throw new Error('Tests require a PostgreSQL database URL.');
}
