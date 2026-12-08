const bcrypt = require('bcrypt');
const pool = require('../db');

const EMAIL_PATTERN =
  /^[^\s@]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;
const BCRYPT_ROUNDS = 12;

function validateRegistration(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'A JSON object is required.';
  }

  const { name, email, password } = body;
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    typeof email !== 'string' ||
    !email.trim() ||
    typeof password !== 'string' ||
    !password
  ) {
    return 'Name, email, and password are required.';
  }

  if (name.trim().length > 255) {
    return 'Name must be 255 characters or fewer.';
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)) {
    return 'A valid email address is required.';
  }

  return null;
}

async function registerUser(req, res, next) {
  const validationError = validateRegistration(req.body);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const name = req.body.name.trim();
  const email = req.body.email.trim().toLowerCase();

  try {
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rowCount > 0) {
      return res.status(409).json({ error: 'Email address is already registered.' });
    }

    const hashedPassword = await bcrypt.hash(req.body.password, BCRYPT_ROUNDS);
    const result = await pool.query(
      `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [name, email, hashedPassword]
    );

    return res.status(201).json({ user: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Email address is already registered.' });
    }

    return next(error);
  }
}

module.exports = { registerUser };
