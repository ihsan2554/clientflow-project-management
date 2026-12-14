const { query } = require('../config/db');

/**
 * Lightweight in-process job that generates deadline / overdue notifications.
 * Runs on startup and then on an interval. De-duplicates by checking for a
 * matching notification created in the last 20 hours.
 */
async function alreadyNotified(userId, type, link) {
  const rows = await query(
    `SELECT id FROM notifications
      WHERE user_id = ? AND type = ? AND link = ?
        AND created_at > DATE_SUB(NOW(), INTERVAL 20 HOUR) LIMIT 1`,
    [userId, type, link]
  );
  return rows.length > 0;
}

async function push(userId, type, title, message, link) {
  if (!userId) return;
  if (await alreadyNotified(userId, type, link)) return;
  await query(
    'INSERT INTO notifications (user_id, type, title, message, link) VALUES (?, ?, ?, ?, ?)',
    [userId, type, title, message, link]
  );
}

async function run() {
  try {
    // Tasks due within 2 days
    const dueSoon = await query(
      `SELECT t.id, t.name, t.assigned_to, t.due_date
         FROM tasks t
        WHERE t.status <> 'completed' AND t.assigned_to IS NOT NULL
          AND t.due_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 2 DAY)`
    );
    for (const t of dueSoon) {
      await push(
        t.assigned_to,
        'task_deadline',
        'Task due soon',
        `"${t.name}" is due on ${t.due_date}`,
        `/tasks?highlight=${t.id}`
      );
    }

    // Overdue tasks
    const overdue = await query(
      `SELECT t.id, t.name, t.assigned_to
         FROM tasks t
        WHERE t.status <> 'completed' AND t.assigned_to IS NOT NULL
          AND t.due_date IS NOT NULL AND t.due_date < CURDATE()`
    );
    for (const t of overdue) {
      await push(
        t.assigned_to,
        'task_overdue',
        'Task overdue',
        `"${t.name}" is overdue`,
        `/tasks?highlight=${t.id}`
      );
    }

    // Project deadlines within 5 days -> notify manager
    const projDue = await query(
      `SELECT p.id, p.name, p.manager_id
         FROM projects p
        WHERE p.status NOT IN ('completed','cancelled') AND p.manager_id IS NOT NULL
          AND p.deadline BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 5 DAY)`
    );
    for (const p of projDue) {
      await push(
        p.manager_id,
        'project_deadline',
        'Project deadline approaching',
        `"${p.name}" is due soon`,
        `/projects/${p.id}`
      );
    }

    // Overdue invoices -> notify creator
    const invOverdue = await query(
      `SELECT i.id, i.invoice_number, i.created_by
         FROM invoices i
        WHERE i.status <> 'paid' AND i.due_date < CURDATE() AND i.created_by IS NOT NULL`
    );
    for (const i of invOverdue) {
      await push(
        i.created_by,
        'invoice_overdue',
        'Invoice overdue',
        `${i.invoice_number} is past its due date`,
        `/invoices/${i.id}`
      );
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[scheduler] run failed:', err.message);
  }
}

function start() {
  run();
  setInterval(run, 6 * 60 * 60 * 1000); // every 6 hours
}

module.exports = { start, run };
