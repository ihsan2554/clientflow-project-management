const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { buildOrderBy } = require('../utils/query');

const STATUSES = ['lead', 'active', 'inactive', 'completed'];

const SORTABLE = {
  company_name: 'c.company_name',
  contact_person: 'c.contact_person',
  status: 'c.status',
  industry: 'c.industry',
  created_at: 'c.created_at',
  project_count: 'project_count',
};

async function list(params = {}) {
  const { search, status, industry, sort = 'created_at', dir = 'desc', limit = 10, offset = 0 } = params;
  const where = [];
  const args = [];

  if (search) {
    where.push('(c.company_name LIKE ? OR c.contact_person LIKE ? OR c.email LIKE ?)');
    args.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  if (status) {
    where.push('c.status = ?');
    args.push(status);
  }
  if (industry) {
    where.push('c.industry = ?');
    args.push(industry);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const orderSql = buildOrderBy(sort, dir, SORTABLE, 'c.created_at');

  const rows = await query(
    `SELECT c.*,
       (SELECT COUNT(*) FROM projects p WHERE p.client_id = c.id) AS project_count,
       (SELECT COALESCE(SUM(i.amount), 0) FROM invoices i WHERE i.client_id = c.id) AS total_billed,
       (SELECT COALESCE(SUM(i.amount_paid), 0) FROM invoices i WHERE i.client_id = c.id) AS total_paid
     FROM clients c
     ${whereSql}
     ${orderSql}
     LIMIT ? OFFSET ?`,
    [...args, Number(limit), Number(offset)]
  );

  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM clients c ${whereSql}`, args);
  return { rows, total };
}

async function getById(id) {
  const rows = await query('SELECT * FROM clients WHERE id = ?', [id]);
  if (!rows.length) throw ApiError.notFound('Client not found');
  const client = rows[0];

  const projects = await query(
    `SELECT p.id, p.name, p.status, p.priority, p.progress, p.budget, p.deadline,
            u.name AS manager_name
       FROM projects p LEFT JOIN users u ON u.id = p.manager_id
      WHERE p.client_id = ? ORDER BY p.created_at DESC`,
    [id]
  );

  const invoices = await query(
    `SELECT id, invoice_number, invoice_date, due_date, amount, amount_paid, status
       FROM invoices WHERE client_id = ? ORDER BY invoice_date DESC`,
    [id]
  );

  const payments = await query(
    `SELECT pay.id, pay.amount, pay.payment_date, pay.method, pay.reference, i.invoice_number
       FROM payments pay JOIN invoices i ON i.id = pay.invoice_id
      WHERE i.client_id = ? ORDER BY pay.payment_date DESC LIMIT 50`,
    [id]
  );

  const notes = await query(
    `SELECT n.*, u.name AS author_name FROM notes n
       LEFT JOIN users u ON u.id = n.created_by
      WHERE n.entity_type = 'client' AND n.entity_id = ?
      ORDER BY n.created_at DESC`,
    [id]
  );

  const [stats] = await query(
    `SELECT
        COUNT(DISTINCT p.id) AS total_projects,
        COALESCE(SUM(CASE WHEN p.status = 'in_progress' THEN 1 ELSE 0 END), 0) AS active_projects,
        COALESCE(SUM(i.amount), 0) AS total_billed,
        COALESCE(SUM(i.amount_paid), 0) AS total_paid
      FROM clients c
      LEFT JOIN projects p ON p.client_id = c.id
      LEFT JOIN invoices i ON i.client_id = c.id
      WHERE c.id = ?`,
    [id]
  );

  return { ...client, projects, invoices, payments, notes, stats };
}

async function create(data, userId) {
  const payload = pick(data);
  const cols = Object.keys(payload);
  const result = await query(
    `INSERT INTO clients (${cols.join(', ')}, created_by) VALUES (${cols.map(() => '?').join(', ')}, ?)`,
    [...cols.map((c) => payload[c]), userId]
  );
  return getById(result.insertId);
}

async function update(id, data) {
  const rows = await query('SELECT id FROM clients WHERE id = ?', [id]);
  if (!rows.length) throw ApiError.notFound('Client not found');
  const payload = pick(data);
  const cols = Object.keys(payload);
  if (!cols.length) return getById(id);
  await query(
    `UPDATE clients SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`,
    [...cols.map((c) => payload[c]), id]
  );
  return getById(id);
}

async function remove(id) {
  const rows = await query('SELECT id FROM clients WHERE id = ?', [id]);
  if (!rows.length) throw ApiError.notFound('Client not found');
  await query('DELETE FROM clients WHERE id = ?', [id]);
}

async function industries() {
  const rows = await query(
    "SELECT DISTINCT industry FROM clients WHERE industry IS NOT NULL AND industry <> '' ORDER BY industry"
  );
  return rows.map((r) => r.industry);
}

function pick(data) {
  const allowed = [
    'company_name', 'contact_person', 'email', 'phone', 'website', 'industry',
    'address', 'city', 'state', 'country', 'status', 'notes',
  ];
  const out = {};
  for (const key of allowed) {
    if (data[key] !== undefined) out[key] = data[key] === '' ? null : data[key];
  }
  return out;
}

module.exports = { list, getById, create, update, remove, industries, STATUSES };
