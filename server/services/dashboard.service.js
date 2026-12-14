const { query } = require('../config/db');

/**
 * For members we restrict figures to projects they manage or belong to.
 * Returns a SQL snippet like "p.id IN (...)" plus its params, or null for
 * admins/managers (full visibility).
 */
function projectScope(user) {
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

async function stats(user) {
  const scope = projectScope(user);
  const pWhere = scope ? `WHERE ${scope.sql}` : '';
  const pParams = scope ? scope.params : [];

  const [clients] = await query('SELECT COUNT(*) AS total FROM clients');

  const [projects] = await query(
    `SELECT
        COUNT(*) AS total,
        SUM(status = 'in_progress') AS active,
        SUM(status = 'completed') AS completed,
        SUM(status = 'on_hold') AS on_hold,
        SUM(status = 'planning') AS planning
      FROM projects p ${pWhere}`,
    pParams
  );

  const taskScope = scope ? `AND ${scope.sql}` : '';
  const [tasks] = await query(
    `SELECT
        SUM(t.status <> 'completed') AS pending,
        SUM(t.status <> 'completed' AND t.due_date IS NOT NULL AND t.due_date < CURDATE()) AS overdue,
        SUM(t.status = 'completed') AS completed,
        COUNT(*) AS total
      FROM tasks t JOIN projects p ON p.id = t.project_id
      WHERE 1=1 ${taskScope}`,
    scope ? scope.params : []
  );

  // Financials - admins/managers only
  let revenue = { total_revenue: 0, pending_payments: 0, total_invoiced: 0 };
  if (user.role !== 'member') {
    const [rev] = await query(
      `SELECT
          COALESCE(SUM(amount_paid), 0) AS total_revenue,
          COALESCE(SUM(amount - amount_paid), 0) AS pending_payments,
          COALESCE(SUM(amount), 0) AS total_invoiced
        FROM invoices`
    );
    revenue = rev;
  }

  const [deadlines] = await query(
    `SELECT COUNT(*) AS upcoming
       FROM projects p
      WHERE p.status NOT IN ('completed','cancelled')
        AND p.deadline IS NOT NULL
        AND p.deadline BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 14 DAY)
        ${scope ? `AND ${scope.sql}` : ''}`,
    scope ? scope.params : []
  );

  return {
    total_clients: Number(clients.total),
    total_projects: Number(projects.total || 0),
    active_projects: Number(projects.active || 0),
    completed_projects: Number(projects.completed || 0),
    planning_projects: Number(projects.planning || 0),
    on_hold_projects: Number(projects.on_hold || 0),
    pending_tasks: Number(tasks.pending || 0),
    overdue_tasks: Number(tasks.overdue || 0),
    completed_tasks: Number(tasks.completed || 0),
    total_tasks: Number(tasks.total || 0),
    total_revenue: Number(revenue.total_revenue || 0),
    pending_payments: Number(revenue.pending_payments || 0),
    total_invoiced: Number(revenue.total_invoiced || 0),
    upcoming_deadlines: Number(deadlines.upcoming || 0),
  };
}

/** Revenue collected per month for the last 6 months. */
async function revenue() {
  const rows = await query(
    `SELECT
        DATE_FORMAT(pay.payment_date, '%Y-%m') AS month,
        SUM(pay.amount) AS collected
      FROM payments pay
      WHERE pay.payment_date >= DATE_SUB(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 5 MONTH)
      GROUP BY DATE_FORMAT(pay.payment_date, '%Y-%m')
      ORDER BY month ASC`
  );

  const invoiced = await query(
    `SELECT
        DATE_FORMAT(invoice_date, '%Y-%m') AS month,
        SUM(amount) AS invoiced
      FROM invoices
      WHERE invoice_date >= DATE_SUB(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 5 MONTH)
      GROUP BY DATE_FORMAT(invoice_date, '%Y-%m')
      ORDER BY month ASC`
  );

  // Merge into a continuous 6-month series
  const map = {};
  const now = new Date();
  const series = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    map[key] = { month: key, collected: 0, invoiced: 0 };
    series.push(map[key]);
  }
  rows.forEach((r) => {
    if (map[r.month]) map[r.month].collected = Number(r.collected);
  });
  invoiced.forEach((r) => {
    if (map[r.month]) map[r.month].invoiced = Number(r.invoiced);
  });
  return series;
}

/** Project status distribution + progress buckets. */
async function projects(user) {
  const scope = projectScope(user);
  const where = scope ? `WHERE ${scope.sql}` : '';
  const params = scope ? scope.params : [];

  const distribution = await query(
    `SELECT status, COUNT(*) AS count FROM projects p ${where} GROUP BY status`,
    params
  );

  const byPriority = await query(
    `SELECT priority, COUNT(*) AS count FROM projects p ${where} GROUP BY priority`,
    params
  );

  const progress = await query(
    `SELECT p.id, p.name, p.progress, p.status, p.deadline, c.company_name AS client_name
       FROM projects p JOIN clients c ON c.id = p.client_id
       ${where ? `${where} AND` : 'WHERE'} p.status NOT IN ('completed','cancelled')
       ORDER BY p.deadline IS NULL, p.deadline ASC
       LIMIT 8`,
    params
  );

  return { distribution, by_priority: byPriority, progress };
}

/** Task completion stats by status + by assignee. */
async function tasks(user) {
  const scope = projectScope(user);
  const scopeSql = scope ? `AND ${scope.sql}` : '';
  const params = scope ? scope.params : [];

  const byStatus = await query(
    `SELECT t.status, COUNT(*) AS count
       FROM tasks t JOIN projects p ON p.id = t.project_id
      WHERE 1=1 ${scopeSql}
      GROUP BY t.status`,
    params
  );

  const byAssignee = await query(
    `SELECT u.name AS assignee,
        SUM(t.status = 'completed') AS completed,
        SUM(t.status <> 'completed') AS open
      FROM tasks t
      JOIN projects p ON p.id = t.project_id
      JOIN users u ON u.id = t.assigned_to
      WHERE 1=1 ${scopeSql}
      GROUP BY u.id, u.name
      ORDER BY (completed + open) DESC
      LIMIT 8`,
    params
  );

  const weekly = await query(
    `SELECT DATE_FORMAT(t.updated_at, '%Y-%m-%d') AS day, COUNT(*) AS completed
       FROM tasks t JOIN projects p ON p.id = t.project_id
      WHERE t.status = 'completed'
        AND t.updated_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
        ${scopeSql}
      GROUP BY day ORDER BY day ASC`,
    params
  );

  return { by_status: byStatus, by_assignee: byAssignee, weekly };
}

/** Everything the dashboard "activity" panels need. */
async function overview(user) {
  const scope = projectScope(user);
  const pWhere = scope ? `WHERE ${scope.sql}` : '';
  const pParams = scope ? scope.params : [];

  const recentProjects = await query(
    `SELECT p.id, p.name, p.status, p.priority, p.progress, p.deadline, c.company_name AS client_name
       FROM projects p JOIN clients c ON c.id = p.client_id
       ${pWhere}
       ORDER BY p.created_at DESC LIMIT 5`,
    pParams
  );

  const recentClients = await query(
    `SELECT id, company_name, contact_person, status, industry, created_at
       FROM clients ORDER BY created_at DESC LIMIT 5`
  );

  const recentActivity = await query(
    `SELECT a.*, u.name AS user_name, u.avatar_url AS user_avatar
       FROM activities a LEFT JOIN users u ON u.id = a.user_id
       ORDER BY a.created_at DESC LIMIT 8`
  );

  const upcomingDeadlines = await query(
    `SELECT p.id, p.name, p.deadline, p.status, c.company_name AS client_name,
        DATEDIFF(p.deadline, CURDATE()) AS days_left
       FROM projects p JOIN clients c ON c.id = p.client_id
      WHERE p.status NOT IN ('completed','cancelled') AND p.deadline IS NOT NULL
        AND p.deadline >= CURDATE()
        ${scope ? `AND ${scope.sql}` : ''}
      ORDER BY p.deadline ASC LIMIT 6`,
    scope ? scope.params : []
  );

  const overdueTasks = await query(
    `SELECT t.id, t.name, t.due_date, t.priority, p.name AS project_name, u.name AS assignee_name,
        DATEDIFF(CURDATE(), t.due_date) AS days_overdue
       FROM tasks t
       JOIN projects p ON p.id = t.project_id
       LEFT JOIN users u ON u.id = t.assigned_to
      WHERE t.status <> 'completed' AND t.due_date IS NOT NULL AND t.due_date < CURDATE()
        ${scope ? `AND ${scope.sql}` : ''}
      ORDER BY t.due_date ASC LIMIT 6`,
    scope ? scope.params : []
  );

  let pendingInvoices = [];
  if (user.role !== 'member') {
    pendingInvoices = await query(
      `SELECT i.id, i.invoice_number, i.amount, i.amount_paid, (i.amount - i.amount_paid) AS remaining_amount,
          i.due_date, i.status, c.company_name AS client_name
         FROM invoices i JOIN clients c ON c.id = i.client_id
        WHERE i.status IN ('sent','partially_paid','overdue')
        ORDER BY i.due_date ASC LIMIT 6`
    );
  }

  return {
    recent_projects: recentProjects,
    recent_clients: recentClients,
    recent_activity: recentActivity,
    upcoming_deadlines: upcomingDeadlines,
    overdue_tasks: overdueTasks,
    pending_invoices: pendingInvoices,
  };
}

module.exports = { stats, revenue, projects, tasks, overview };
