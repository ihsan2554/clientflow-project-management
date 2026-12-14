const bcrypt = require('bcryptjs');
const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { buildOrderBy } = require('../utils/query');

const SALT_ROUNDS = 10;
const PUBLIC = 'id, name, email, role, department, phone, status, avatar_url, created_at, updated_at';

const SORTABLE = {
  name: 'u.name',
  email: 'u.email',
  role: 'u.role',
  created_at: 'u.created_at',
};

async function list(params = {}) {
  const { search, role, status, department, sort = 'name', dir = 'asc', limit = 100, offset = 0 } = params;
  const where = [];
  const args = [];

  if (search) {
    where.push('(u.name LIKE ? OR u.email LIKE ?)');
    args.push(`%${search}%`, `%${search}%`);
  }
  if (role) {
    where.push('u.role = ?');
    args.push(role);
  }
  if (status) {
    where.push('u.status = ?');
    args.push(status);
  }
  if (department) {
    where.push('u.department = ?');
    args.push(department);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const orderSql = buildOrderBy(sort, dir, SORTABLE, 'u.name');

  const rows = await query(
    `SELECT ${PUBLIC.split(', ').map((c) => `u.${c}`).join(', ')},
       (SELECT COUNT(*) FROM project_members pm WHERE pm.user_id = u.id) AS project_count,
       (SELECT COUNT(*) FROM tasks t WHERE t.assigned_to = u.id AND t.status <> 'completed') AS open_task_count
     FROM users u
     ${whereSql}
     ${orderSql}
     LIMIT ? OFFSET ?`,
    [...args, Number(limit), Number(offset)]
  );

  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM users u ${whereSql}`, args);
  return { rows, total };
}

async function getById(id) {
  const rows = await query(
    `SELECT ${PUBLIC.split(', ').map((c) => `u.${c}`).join(', ')} FROM users u WHERE u.id = ?`,
    [id]
  );
  if (!rows.length) throw ApiError.notFound('User not found');

  const projects = await query(
    `SELECT p.id, p.name, p.status, pm.role_in_project
       FROM project_members pm JOIN projects p ON p.id = pm.project_id
      WHERE pm.user_id = ? ORDER BY p.updated_at DESC`,
    [id]
  );
  const managed = await query(
    `SELECT id, name, status FROM projects WHERE manager_id = ? ORDER BY updated_at DESC`,
    [id]
  );
  const tasks = await query(
    `SELECT t.id, t.name, t.status, t.priority, t.due_date, p.name AS project_name
       FROM tasks t JOIN projects p ON p.id = t.project_id
      WHERE t.assigned_to = ? ORDER BY t.due_date IS NULL, t.due_date ASC LIMIT 50`,
    [id]
  );

  return { ...rows[0], projects, managed_projects: managed, tasks };
}

async function create(data) {
  const { name, email, password, role = 'member', department = null, phone = null, status = 'active' } = data;
  const existing = await query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length) throw ApiError.conflict('An account with that email already exists');
  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  const result = await query(
    'INSERT INTO users (name, email, password, role, department, phone, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [name, email, hash, role, department, phone, status]
  );
  return getById(result.insertId);
}

async function update(id, data) {
  const rows = await query('SELECT id FROM users WHERE id = ?', [id]);
  if (!rows.length) throw ApiError.notFound('User not found');

  const fields = [];
  const args = [];
  const allowed = ['name', 'email', 'role', 'department', 'phone', 'status', 'avatar_url'];
  for (const key of allowed) {
    if (data[key] !== undefined) {
      fields.push(`${key} = ?`);
      args.push(data[key] === '' ? null : data[key]);
    }
  }
  if (data.password) {
    fields.push('password = ?');
    args.push(await bcrypt.hash(data.password, SALT_ROUNDS));
  }
  if (!fields.length) return getById(id);

  args.push(id);
  try {
    await query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, args);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw ApiError.conflict('That email is already in use');
    throw err;
  }
  return getById(id);
}

async function remove(id, currentUserId) {
  if (Number(id) === Number(currentUserId)) {
    throw ApiError.badRequest('You cannot delete your own account');
  }
  const rows = await query('SELECT id FROM users WHERE id = ?', [id]);
  if (!rows.length) throw ApiError.notFound('User not found');
  await query('DELETE FROM users WHERE id = ?', [id]);
}

async function distinctDepartments() {
  const rows = await query(
    "SELECT DISTINCT department FROM users WHERE department IS NOT NULL AND department <> '' ORDER BY department"
  );
  return rows.map((r) => r.department);
}

module.exports = { list, getById, create, update, remove, distinctDepartments };
