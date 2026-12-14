const { query, transaction } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { buildOrderBy } = require('../utils/query');
const notification = require('./notification.service');
const activity = require('./activity.service');

const STATUSES = ['planning', 'in_progress', 'on_hold', 'completed', 'cancelled'];
const PRIORITIES = ['low', 'medium', 'high', 'critical'];

const SORTABLE = {
  name: 'p.name',
  status: 'p.status',
  priority: "FIELD(p.priority,'low','medium','high','critical')",
  progress: 'p.progress',
  deadline: 'p.deadline',
  budget: 'p.budget',
  created_at: 'p.created_at',
};

const BASE_SELECT = `
  SELECT p.*,
    c.company_name AS client_name,
    u.name AS manager_name,
    u.avatar_url AS manager_avatar,
    COALESCE(fin.amount_paid, 0) AS amount_paid,
    (p.budget - COALESCE(fin.amount_paid, 0)) AS remaining_amount,
    (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) AS task_count,
    (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'completed') AS completed_task_count,
    (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id) AS member_count
  FROM projects p
  JOIN clients c ON c.id = p.client_id
  LEFT JOIN users u ON u.id = p.manager_id
  LEFT JOIN (
    SELECT project_id, SUM(amount_paid) AS amount_paid
    FROM invoices WHERE project_id IS NOT NULL GROUP BY project_id
  ) fin ON fin.project_id = p.id
`;

/**
 * Restrict a member's project list to projects they manage or belong to.
 */
function accessClause(user, args) {
  if (user.role === 'admin') return '';
  if (user.role === 'manager') {
    args.push(user.id, user.id);
    return '(p.manager_id = ? OR EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = ?))';
  }
  args.push(user.id, user.id);
  return '(p.manager_id = ? OR EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = ?))';
}

async function list(params, user) {
  const { search, status, priority, client_id, manager_id, sort = 'created_at', dir = 'desc', limit = 10, offset = 0 } = params;
  const where = [];
  const args = [];

  const acc = accessClause(user, args);
  if (acc) where.push(acc);

  if (search) {
    where.push('(p.name LIKE ? OR c.company_name LIKE ?)');
    args.push(`%${search}%`, `%${search}%`);
  }
  if (status) {
    where.push('p.status = ?');
    args.push(status);
  }
  if (priority) {
    where.push('p.priority = ?');
    args.push(priority);
  }
  if (client_id) {
    where.push('p.client_id = ?');
    args.push(client_id);
  }
  if (manager_id) {
    where.push('p.manager_id = ?');
    args.push(manager_id);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const orderSql = buildOrderBy(sort, dir, SORTABLE, 'p.created_at');

  const rows = await query(
    `${BASE_SELECT} ${whereSql} ${orderSql} LIMIT ? OFFSET ?`,
    [...args, Number(limit), Number(offset)]
  );

  const [{ total }] = await query(
    `SELECT COUNT(*) AS total FROM projects p JOIN clients c ON c.id = p.client_id ${whereSql}`,
    args
  );
  return { rows, total };
}

async function assertAccess(projectId, user) {
  const rows = await query(
    `SELECT p.id, p.manager_id,
       EXISTS(SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = ?) AS is_member
     FROM projects p WHERE p.id = ?`,
    [user.id, projectId]
  );
  if (!rows.length) throw ApiError.notFound('Project not found');
  const p = rows[0];
  if (user.role === 'admin') return p;
  if (p.manager_id === user.id || p.is_member) return p;
  throw ApiError.forbidden('You do not have access to this project');
}

async function getById(id, user) {
  await assertAccess(id, user);
  const rows = await query(`${BASE_SELECT} WHERE p.id = ?`, [id]);
  const project = rows[0];

  const members = await query(
    `SELECT pm.id AS membership_id, pm.role_in_project, u.id, u.name, u.email, u.role, u.avatar_url,
       (SELECT COUNT(*) FROM tasks t WHERE t.project_id = pm.project_id AND t.assigned_to = u.id) AS task_count
       FROM project_members pm JOIN users u ON u.id = pm.user_id
      WHERE pm.project_id = ? ORDER BY u.name`,
    [id]
  );

  const tasks = await query(
    `SELECT t.*, u.name AS assignee_name, u.avatar_url AS assignee_avatar
       FROM tasks t LEFT JOIN users u ON u.id = t.assigned_to
      WHERE t.project_id = ?
      ORDER BY FIELD(t.status,'todo','in_progress','review','completed'),
               t.due_date IS NULL, t.due_date ASC`,
    [id]
  );

  const notes = await query(
    `SELECT n.*, u.name AS author_name FROM notes n
       LEFT JOIN users u ON u.id = n.created_by
      WHERE n.entity_type = 'project' AND n.entity_id = ?
      ORDER BY n.created_at DESC`,
    [id]
  );

  const invoices = await query(
    `SELECT id, invoice_number, invoice_date, due_date, amount, amount_paid, status
       FROM invoices WHERE project_id = ? ORDER BY invoice_date DESC`,
    [id]
  );

  const activities = await query(
    `SELECT a.*, u.name AS user_name FROM activities a
       LEFT JOIN users u ON u.id = a.user_id
      WHERE a.entity_type = 'project' AND a.entity_id = ?
      ORDER BY a.created_at DESC LIMIT 40`,
    [id]
  );

  const [financials] = await query(
    `SELECT
        p.budget,
        COALESCE(SUM(i.amount), 0) AS total_invoiced,
        COALESCE(SUM(i.amount_paid), 0) AS amount_paid,
        (p.budget - COALESCE(SUM(i.amount_paid), 0)) AS remaining_amount
      FROM projects p LEFT JOIN invoices i ON i.project_id = p.id
      WHERE p.id = ? GROUP BY p.id, p.budget`,
    [id]
  );

  return { ...project, members, tasks, notes, invoices, activities, financials };
}

async function create(data, user) {
  const { name, client_id, description = null, manager_id = null, start_date = null, deadline = null,
    budget = 0, status = 'planning', priority = 'medium', progress = 0, members = [] } = data;

  const client = await query('SELECT id FROM clients WHERE id = ?', [client_id]);
  if (!client.length) throw ApiError.badRequest('Selected client does not exist');

  const newId = await transaction(async (conn) => {
    const [result] = await conn.query(
      `INSERT INTO projects (name, client_id, description, manager_id, start_date, deadline, budget, status, priority, progress, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, client_id, description, manager_id || null, start_date || null, deadline || null,
        budget || 0, status, priority, progress || 0, user.id]
    );
    const pid = result.insertId;

    const uniqueMembers = [...new Set((members || []).map(Number).filter(Boolean))];
    for (const uid of uniqueMembers) {
      await conn.query(
        'INSERT IGNORE INTO project_members (project_id, user_id) VALUES (?, ?)',
        [pid, uid]
      );
    }

    await activity.log({
      userId: user.id,
      action: 'project.created',
      entityType: 'project',
      entityId: pid,
      description: `${user.name} created project ${name}`,
    }, conn);

    return pid;
  });

  if (data.manager_id && Number(data.manager_id) !== user.id) {
    await notification.notify({
      userId: Number(data.manager_id),
      type: 'project_assigned',
      title: 'You are managing a new project',
      message: `You were assigned as manager of "${name}"`,
      link: `/projects/${newId}`,
    });
  }

  return getById(newId, user);
}

async function update(id, data, user) {
  const existing = await assertAccess(id, user);
  const current = await query('SELECT * FROM projects WHERE id = ?', [id]);
  const before = current[0];

  const fields = [];
  const args = [];
  const allowed = ['name', 'client_id', 'description', 'manager_id', 'start_date', 'deadline',
    'budget', 'status', 'priority', 'progress'];
  for (const key of allowed) {
    if (data[key] !== undefined) {
      fields.push(`${key} = ?`);
      args.push(data[key] === '' ? null : data[key]);
    }
  }
  if (fields.length) {
    args.push(id);
    await query(`UPDATE projects SET ${fields.join(', ')} WHERE id = ?`, args);
  }

  if (data.status && data.status !== before.status) {
    await activity.log({
      userId: user.id,
      action: 'project.status_changed',
      entityType: 'project',
      entityId: id,
      description: `${user.name} changed project status from ${before.status} to ${data.status}`,
    });
  } else {
    await activity.log({
      userId: user.id,
      action: 'project.updated',
      entityType: 'project',
      entityId: id,
      description: `${user.name} updated project ${before.name}`,
    });
  }

  if (data.manager_id && Number(data.manager_id) !== before.manager_id && Number(data.manager_id) !== user.id) {
    await notification.notify({
      userId: Number(data.manager_id),
      type: 'project_assigned',
      title: 'You are managing a project',
      message: `You were assigned as manager of "${before.name}"`,
      link: `/projects/${id}`,
    });
  }

  void existing;
  return getById(id, user);
}

async function remove(id) {
  const rows = await query('SELECT id FROM projects WHERE id = ?', [id]);
  if (!rows.length) throw ApiError.notFound('Project not found');
  await query('DELETE FROM projects WHERE id = ?', [id]);
}

async function addMember(projectId, userId, roleInProject, actor) {
  await assertAccess(projectId, actor);
  const u = await query('SELECT id, name FROM users WHERE id = ?', [userId]);
  if (!u.length) throw ApiError.badRequest('Selected user does not exist');
  const p = await query('SELECT name FROM projects WHERE id = ?', [projectId]);

  try {
    await query(
      'INSERT INTO project_members (project_id, user_id, role_in_project) VALUES (?, ?, ?)',
      [projectId, userId, roleInProject || 'Contributor']
    );
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw ApiError.conflict('That user is already on this project');
    throw err;
  }

  await activity.log({
    userId: actor.id,
    action: 'member.assigned',
    entityType: 'project',
    entityId: projectId,
    description: `${actor.name} added ${u[0].name} to ${p[0].name}`,
  });
  await notification.notify({
    userId: Number(userId),
    type: 'project_assigned',
    title: 'Added to a project',
    message: `You were added to "${p[0].name}"`,
    link: `/projects/${projectId}`,
  });

  return getById(projectId, actor);
}

async function removeMember(projectId, userId, actor) {
  await assertAccess(projectId, actor);
  await query('DELETE FROM project_members WHERE project_id = ? AND user_id = ?', [projectId, userId]);
  await activity.log({
    userId: actor.id,
    action: 'member.removed',
    entityType: 'project',
    entityId: projectId,
    description: `${actor.name} removed a team member from the project`,
  });
  return getById(projectId, actor);
}

module.exports = {
  list, getById, create, update, remove, addMember, removeMember, assertAccess, STATUSES, PRIORITIES,
};
