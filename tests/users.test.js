const fs = require('node:fs/promises');
const path = require('node:path');
const bcrypt = require('bcrypt');
const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db');

const createdEmails = new Set();

function createRegistration(overrides = {}) {
  return {
    name: 'Test User',
    email: `test-${Date.now()}-${Math.random().toString(16).slice(2)}@example.com`,
    password: 'a-strong-test-password',
    ...overrides
  };
}

function assertIsTestDatabase() {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('Integration tests require NODE_ENV=test.');
  }

  let databaseName;
  try {
    databaseName = process.env.DATABASE_URL
      ? decodeURIComponent(new URL(process.env.DATABASE_URL).pathname.slice(1))
      : process.env.DB_NAME;
    if (!databaseName) {
      throw new Error('Database name is not configured.');
    }
  } catch (error) {
    throw new Error('Integration tests require a valid database configuration.', { cause: error });
  }

  if (!/(^|[_-])test($|[_-])/i.test(databaseName)) {
    throw new Error(
      `Refusing to run integration tests against non-test database "${databaseName}".`
    );
  }
}

beforeAll(async () => {
  assertIsTestDatabase();
  const schema = await fs.readFile(path.join(__dirname, '..', 'src', 'schema.sql'), 'utf8');
  await pool.query(schema);
});

afterEach(async () => {
  if (createdEmails.size > 0) {
    await pool.query('DELETE FROM users WHERE email = ANY($1::varchar[])', [
      Array.from(createdEmails)
    ]);
    createdEmails.clear();
  }
});

afterAll(async () => {
  await pool.end();
});

describe('POST /users', () => {
  test('creates a user and stores a bcrypt password hash', async () => {
    const registration = createRegistration();
    createdEmails.add(registration.email);

    const response = await request(app)
      .post('/users')
      .send(registration)
      .expect(201);

    expect(response.body.user).toEqual(
      expect.objectContaining({
        name: registration.name,
        email: registration.email
      })
    );
    expect(response.body.user).toHaveProperty('id');
    expect(response.body.user).toHaveProperty('created_at');
    expect(response.body.user).not.toHaveProperty('password');

    const result = await pool.query(
      'SELECT id, name, email, password FROM users WHERE email = $1',
      [registration.email]
    );
    expect(result.rowCount).toBe(1);
    expect(result.rows[0]).toEqual(
      expect.objectContaining({
        name: registration.name,
        email: registration.email
      })
    );
    expect(result.rows[0].password).not.toBe(registration.password);
    expect(await bcrypt.compare(registration.password, result.rows[0].password)).toBe(true);
  });

  test('returns 400 when a required field is missing', async () => {
    await request(app)
      .post('/users')
      .send({ name: 'Test User', email: 'missing-password@example.com' })
      .expect(400);
  });

  test('returns 400 for an invalid email address', async () => {
    await request(app)
      .post('/users')
      .send(createRegistration({ email: 'not-an-email' }))
      .expect(400);

    await request(app)
      .post('/users')
      .send(createRegistration({ email: 'person@.example.com' }))
      .expect(400);
  });

  test('returns 409 when the email is already registered', async () => {
    const registration = createRegistration();
    createdEmails.add(registration.email);

    await request(app).post('/users').send(registration).expect(201);
    await request(app).post('/users').send(registration).expect(409);
  });
});
