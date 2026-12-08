# E-commerce User Registration API

A small Express API that registers users in PostgreSQL. Passwords are hashed with
bcrypt before storage, database statements are parameterized, and the integration
suite exercises the HTTP endpoint against a real PostgreSQL database.

## Technology

- Node.js and Express
- PostgreSQL with `pg`
- bcrypt password hashing
- Jest and Supertest integration tests
- GitHub Actions

## Prerequisites

- Node.js 22 or later and npm
- PostgreSQL 16 or later

## Set up PostgreSQL

Create a database for the application (and a separate database whose name
contains `test` for integration testing). For example, from `psql` as a
PostgreSQL administrator:

```sql
CREATE DATABASE ecommerce;
CREATE DATABASE ecommerce_test;
```

The application expects the `users` table to exist. Copy the example environment
file, set `DATABASE_URL` to your application database (for example,
`ecommerce`), then initialize its schema:

```powershell
Copy-Item .env.example .env
# Edit .env and change DATABASE_URL to the application database before setup.
npm run db:setup
```

Set the connection URL to match your PostgreSQL username, password, host, port,
and database. The example URL points to `ecommerce_test` for safe local test runs;
do not use that test database for application data.

## Configure environment

Copy `.env.example` to `.env` and set values appropriate for your environment.
The application accepts either `DATABASE_URL` or the individual `DB_*` values:

```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your-password
DB_NAME=assignment2
```

Integration tests require `NODE_ENV=test` and a database name containing `test`;
they reject other database names to prevent accidental execution against a
development or production database. Do not commit `.env` or real credentials.

## Install and run

```sh
npm install
npm start
```

For development with automatic restarts:

```sh
npm run dev
```

## Register a user

`POST /users` accepts JSON with `name`, `email`, and `password`:

```sh
curl -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Ada Lovelace","email":"ada@example.com","password":"correct-horse-battery"}'
```

Successful requests return `201 Created`. The response contains the new user's
`id`, `name`, `email`, and `created_at`; it never includes the password or hash.
Missing or invalid data returns `400 Bad Request`, and an existing email returns
`409 Conflict`. Unexpected errors return `500 Internal Server Error`.

To confirm persistence, query PostgreSQL directly:

```sql
SELECT id, name, email, created_at FROM users;
```

The table's `password` column contains a bcrypt hash, not the submitted password.

## Integration tests

Start PostgreSQL and create a dedicated test database, such as `ecommerce_test`.
Set `NODE_ENV=test` and configure `DB_NAME=ecommerce_test` (or set
`DATABASE_URL` to that database), then run:

```sh
npm test
```

Jest targets `ecommerce_test` by default, even when `.env` points to your
application database. It reuses the configured connection credentials while
changing only the database name. To choose another isolated test database, set
`TEST_DB_NAME` or `TEST_DATABASE_URL`; the database name must contain `test`.

Jest applies the schema to the test database, makes real HTTP requests with
Supertest, queries PostgreSQL to verify persistence and password hashing, and
removes test users after each test. The tests do not mock the API or database.

## GitHub Actions

The workflow at `.github/workflows/test.yml` runs on every push. GitHub Actions
starts a PostgreSQL service container, waits for its health check, installs
dependencies, and runs `npm test` against the isolated `ecommerce_test` database.
No database credentials or repository secrets are required for this local
service-container configuration.
