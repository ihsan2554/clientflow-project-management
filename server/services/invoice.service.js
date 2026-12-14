const { query, transaction } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { buildOrderBy } = require('../utils/query');
const notification = require('./notification.service');
const activity = require('./activity.service');

const STATUSES = ['draft', 'sent', 'paid', 'partially_paid', 'overdue'];
const METHODS = ['bank_transfer', 'credit_card', 'cash', 'cheque', 'paypal', 'other'];

const SORTABLE = {
  invoice_number: 'i.invoice_number',
  invoice_date: 'i.invoice_date',
  due_date: 'i.due_date',
  amount: 'i.amount',
  status: 'i.status',
  client: 'c.company_name',
};

const BASE_SELECT = `
  SELECT i.*,
    (i.amount - i.amount_paid) AS remaining_amount,
    c.company_name AS client_name,
    p.name AS project_name,
    (SELECT MAX(pay.payment_date) FROM payments pay WHERE pay.invoice_id = i.id) AS last_payment_date
  FROM invoices i
  JOIN clients c ON c.id = i.client_id
  LEFT JOIN projects p ON p.id = i.project_id
`;

/**
 * Derive the correct status from the numbers + explicit intent.
 */
function deriveStatus({ amount, amount_paid, due_date, status }) {
  const amt = Number(amount);
  const paid = Number(amount_paid);
  const today = new Date().toISOString().slice(0, 10);

  if (status === 'draft' && paid === 0) return 'draft';
  if (amt > 0 && paid >= amt) return 'paid';
  if (due_date && due_date < today && paid < amt) return 'overdue';
  if (paid > 0) return 'partially_paid';
  return status === 'draft' ? 'draft' : 'sent';
}

async function list(params = {}) {
  const { search, status, client_id, project_id, date_from, date_to,
    sort = 'invoice_date', dir = 'desc', limit = 10, offset = 0 } = params;
  const where = [];
  const args = [];

  if (search) {
    where.push('(i.invoice_number LIKE ? OR c.company_name LIKE ?)');
    args.push(`%${search}%`, `%${search}%`);
  }
  if (status) {
    where.push('i.status = ?');
    args.push(status);
  }
  if (client_id) {
    where.push('i.client_id = ?');
    args.push(client_id);
  }
  if (project_id) {
    where.push('i.project_id = ?');
    args.push(project_id);
  }
  if (date_from) {
    where.push('i.invoice_date >= ?');
    args.push(date_from);
  }
  if (date_to) {
    where.push('i.invoice_date <= ?');
    args.push(date_to);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const orderSql = buildOrderBy(sort, dir, SORTABLE, 'i.invoice_date');

  const rows = await query(
    `${BASE_SELECT} ${whereSql} ${orderSql} LIMIT ? OFFSET ?`,
    [...args, Number(limit), Number(offset)]
  );
  const [{ total }] = await query(
    `SELECT COUNT(*) AS total FROM invoices i JOIN clients c ON c.id = i.client_id ${whereSql}`,
    args
  );

  const [totals] = await query(
    `SELECT
        COALESCE(SUM(i.amount), 0) AS total_amount,
        COALESCE(SUM(i.amount_paid), 0) AS total_paid,
        COALESCE(SUM(i.amount - i.amount_paid), 0) AS total_outstanding
      FROM invoices i JOIN clients c ON c.id = i.client_id ${whereSql}`,
    args
  );

  return { rows, total, totals };
}

async function getById(id) {
  const rows = await query(`${BASE_SELECT} WHERE i.id = ?`, [id]);
  if (!rows.length) throw ApiError.notFound('Invoice not found');
  const payments = await query(
    `SELECT pay.*, u.name AS recorded_by_name FROM payments pay
       LEFT JOIN users u ON u.id = pay.recorded_by
      WHERE pay.invoice_id = ? ORDER BY pay.payment_date DESC, pay.id DESC`,
    [id]
  );
  return { ...rows[0], payments };
}

async function nextInvoiceNumber() {
  const year = new Date().getFullYear();
  const [row] = await query(
    `SELECT invoice_number FROM invoices WHERE invoice_number LIKE ?
      ORDER BY invoice_number DESC LIMIT 1`,
    [`INV-${year}-%`]
  );
  let seq = 1;
  if (row) {
    const parts = row.invoice_number.split('-');
    seq = parseInt(parts[2], 10) + 1;
  }
  return `INV-${year}-${String(seq).padStart(4, '0')}`;
}

async function create(data, user) {
  const { client_id, project_id = null, invoice_date, due_date, amount,
    notes = null, status = 'draft' } = data;

  const client = await query('SELECT id FROM clients WHERE id = ?', [client_id]);
  if (!client.length) throw ApiError.badRequest('Selected client does not exist');
  if (project_id) {
    const p = await query('SELECT id FROM projects WHERE id = ? AND client_id = ?', [project_id, client_id]);
    if (!p.length) throw ApiError.badRequest('Selected project does not belong to this client');
  }

  const invoiceNumber = data.invoice_number || (await nextInvoiceNumber());
  const derived = deriveStatus({ amount, amount_paid: 0, due_date, status });

  const result = await query(
    `INSERT INTO invoices (invoice_number, client_id, project_id, invoice_date, due_date, amount, amount_paid, status, notes, created_by)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
    [invoiceNumber, client_id, project_id || null, invoice_date, due_date, amount, derived, notes, user.id]
  );

  await activity.log({
    userId: user.id,
    action: 'invoice.created',
    entityType: 'invoice',
    entityId: result.insertId,
    description: `${user.name} created invoice ${invoiceNumber}`,
  });

  return getById(result.insertId);
}

async function update(id, data, user) {
  const rows = await query('SELECT * FROM invoices WHERE id = ?', [id]);
  if (!rows.length) throw ApiError.notFound('Invoice not found');
  const before = rows[0];

  const fields = [];
  const args = [];
  const allowed = ['client_id', 'project_id', 'invoice_date', 'due_date', 'amount', 'notes', 'status'];
  for (const key of allowed) {
    if (data[key] !== undefined) {
      fields.push(`${key} = ?`);
      args.push(data[key] === '' ? null : data[key]);
    }
  }

  const nextAmount = data.amount !== undefined ? Number(data.amount) : Number(before.amount);
  const nextDue = data.due_date !== undefined ? data.due_date : before.due_date;
  const nextStatusIntent = data.status !== undefined ? data.status : before.status;
  const derived = deriveStatus({
    amount: nextAmount,
    amount_paid: Number(before.amount_paid),
    due_date: nextDue,
    status: nextStatusIntent,
  });
  fields.push('status = ?');
  args.push(derived);

  args.push(id);
  await query(`UPDATE invoices SET ${fields.join(', ')} WHERE id = ?`, args);

  await activity.log({
    userId: user.id,
    action: 'invoice.updated',
    entityType: 'invoice',
    entityId: id,
    description: `${user.name} updated invoice ${before.invoice_number}`,
  });

  return getById(id);
}

async function remove(id) {
  const rows = await query('SELECT id FROM invoices WHERE id = ?', [id]);
  if (!rows.length) throw ApiError.notFound('Invoice not found');
  await query('DELETE FROM invoices WHERE id = ?', [id]);
}

async function listPayments(invoiceId) {
  const inv = await query('SELECT id FROM invoices WHERE id = ?', [invoiceId]);
  if (!inv.length) throw ApiError.notFound('Invoice not found');
  return query(
    `SELECT pay.*, u.name AS recorded_by_name FROM payments pay
       LEFT JOIN users u ON u.id = pay.recorded_by
      WHERE pay.invoice_id = ? ORDER BY pay.payment_date DESC, pay.id DESC`,
    [invoiceId]
  );
}

async function recordPayment(invoiceId, data, user) {
  const { amount, payment_date, method = 'bank_transfer', reference = null, notes = null } = data;

  return transaction(async (conn) => {
    const [invRows] = await conn.query('SELECT * FROM invoices WHERE id = ? FOR UPDATE', [invoiceId]);
    if (!invRows.length) throw ApiError.notFound('Invoice not found');
    const invoice = invRows[0];

    const pay = Number(amount);
    const remaining = Number(invoice.amount) - Number(invoice.amount_paid);
    if (pay <= 0) throw ApiError.badRequest('Payment amount must be greater than zero');
    if (pay > remaining + 0.001) {
      throw ApiError.badRequest(
        `Payment exceeds the remaining balance of ${remaining.toFixed(2)}`
      );
    }

    const [payResult] = await conn.query(
      `INSERT INTO payments (invoice_id, amount, payment_date, method, reference, notes, recorded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [invoiceId, pay, payment_date, method, reference, notes, user.id]
    );

    const newPaid = Number(invoice.amount_paid) + pay;
    const derived = deriveStatus({
      amount: invoice.amount,
      amount_paid: newPaid,
      due_date: invoice.due_date,
      status: invoice.status,
    });
    await conn.query('UPDATE invoices SET amount_paid = ?, status = ? WHERE id = ?', [
      newPaid,
      derived,
      invoiceId,
    ]);

    await activity.log(
      {
        userId: user.id,
        action: 'payment.recorded',
        entityType: 'invoice',
        entityId: invoiceId,
        description: `${user.name} recorded a ${formatMoney(pay)} payment on ${invoice.invoice_number}`,
      },
      conn
    );

    if (invoice.created_by && invoice.created_by !== user.id) {
      await notification.notify(
        {
          userId: invoice.created_by,
          type: 'payment_received',
          title: 'Payment received',
          message: `${formatMoney(pay)} received for ${invoice.invoice_number}`,
          link: `/invoices/${invoiceId}`,
        },
        conn
      );
    }

    void payResult;
    const [rows] = await conn.query(`${BASE_SELECT} WHERE i.id = ?`, [invoiceId]);
    const [payments] = await conn.query(
      `SELECT pay.*, u.name AS recorded_by_name FROM payments pay
         LEFT JOIN users u ON u.id = pay.recorded_by
        WHERE pay.invoice_id = ? ORDER BY pay.payment_date DESC, pay.id DESC`,
      [invoiceId]
    );
    return { ...rows[0], payments };
  });
}

function formatMoney(n) {
  return `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

module.exports = {
  list, getById, create, update, remove, listPayments, recordPayment,
  nextInvoiceNumber, STATUSES, METHODS,
};
