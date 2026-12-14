const { query } = require('../config/db');

function scopeFilter(user) {
  if (user.role === 'admin' || user.role === 'manager') return null;
  return {
    sql: `p.id IN (
      SELECT id FROM projects WHERE manager_id = ?
      UNION
      SELECT project_id FROM project_members WHERE user_id = ?
    )`,
    params: [user.id, user.id],
  };
}

async function events({ from, to }, user) {
  const scope = scopeFilter(user);
  const start = from || new Date().toISOString().slice(0, 10);
  const end = to || start;

  const projects = await query(
    `SELECT p.id, p.name, p.deadline AS date, p.status, c.company_name AS client_name
       FROM projects p JOIN clients c ON c.id = p.client_id
      WHERE p.deadline BETWEEN ? AND ?
        ${scope ? `AND ${scope.sql}` : ''}`,
    scope ? [start, end, ...scope.params] : [start, end]
  );

  const tasks = await query(
    `SELECT t.id, t.name, t.due_date AS date, t.status, t.priority, p.name AS project_name
       FROM tasks t JOIN projects p ON p.id = t.project_id
      WHERE t.due_date BETWEEN ? AND ?
        ${scope ? `AND ${scope.sql}` : ''}`,
    scope ? [start, end, ...scope.params] : [start, end]
  );

  let invoices = [];
  if (user.role !== 'member') {
    invoices = await query(
      `SELECT i.id, i.invoice_number AS name, i.due_date AS date, i.status,
          c.company_name AS client_name, i.amount
         FROM invoices i JOIN clients c ON c.id = i.client_id
        WHERE i.due_date BETWEEN ? AND ?`,
      [start, end]
    );
  }

  return [
    ...projects.map((p) => ({
      id: `project-${p.id}`,
      type: 'project',
      title: p.name,
      date: p.date,
      link: `/projects/${p.id}`,
      meta: { status: p.status, client: p.client_name },
    })),
    ...tasks.map((t) => ({
      id: `task-${t.id}`,
      type: 'task',
      title: t.name,
      date: t.date,
      link: `/tasks?highlight=${t.id}`,
      meta: { status: t.status, priority: t.priority, project: t.project_name },
    })),
    ...invoices.map((i) => ({
      id: `invoice-${i.id}`,
      type: 'invoice',
      title: i.name,
      date: i.date,
      link: `/invoices/${i.id}`,
      meta: { status: i.status, client: i.client_name, amount: i.amount },
    })),
  ];
}

module.exports = { events };
