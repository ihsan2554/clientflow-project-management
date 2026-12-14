const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');
const activity = require('./activity.service');

const SALT_ROUNDS = 10;
const PUBLIC_FIELDS =
  'id, name, email, role, department, phone, status, avatar_url, created_at';

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwt.secret, {
    expiresIn: env.jwt.expiresIn,
  });
}

async function register({ name, email, password, role }) {
  const existing = await query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
  if (existing.length) throw ApiError.conflict('An account with that email already exists');

  // First user ever becomes admin; subsequent self-registrations are members.
  const [{ count }] = await query('SELECT COUNT(*) AS count FROM users');
  const assignedRole = count === 0 ? 'admin' : role && ['manager', 'member'].includes(role) ? role : 'member';

  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  const result = await query(
    'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
    [name, email, hash, assignedRole]
  );

  const rows = await query(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ?`, [result.insertId]);
  const user = rows[0];
  await activity.log({
    userId: user.id,
    action: 'user.registered',
    entityType: 'user',
    entityId: user.id,
    description: `${user.name} created an account`,
  });
  return { user, token: signToken(user) };
}

async function login({ email, password }) {
  const rows = await query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
  const user = rows[0];
  if (!user) throw ApiError.unauthorized('Invalid email or password');

  const match = await bcrypt.compare(password, user.password);
  if (!match) throw ApiError.unauthorized('Invalid email or password');
  if (user.status !== 'active') throw ApiError.forbidden('Your account is inactive');

  delete user.password;
  await activity.log({
    userId: user.id,
    action: 'auth.login',
    entityType: 'user',
    entityId: user.id,
    description: `${user.name} logged in`,
  });
  return { user, token: signToken(user) };
}

async function me(userId) {
  const rows = await query(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ?`, [userId]);
  if (!rows.length) throw ApiError.notFound('User not found');
  return rows[0];
}

/**
 * Self-service profile update. Cannot change role or status here.
 */
async function updateProfile(userId, data) {
  const fields = [];
  const args = [];
  for (const key of ['name', 'email', 'phone', 'department', 'avatar_url']) {
    if (data[key] !== undefined) {
      fields.push(`${key} = ?`);
      args.push(data[key] === '' ? null : data[key]);
    }
  }
  if (data.password) {
    fields.push('password = ?');
    args.push(await bcrypt.hash(data.password, SALT_ROUNDS));
  }
  if (!fields.length) return me(userId);
  args.push(userId);
  try {
    await query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, args);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw ApiError.conflict('That email is already in use');
    throw err;
  }
  return me(userId);
}

module.exports = { register, login, me, updateProfile, signToken, SALT_ROUNDS };
