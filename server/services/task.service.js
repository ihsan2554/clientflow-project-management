const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { buildOrderBy } = require('../utils/query');
const notification = require('./notification.service');
const activity = require('./activity.service');

const STATUSES = ['todo', 'in_progress', 'review', 'completed'];
const PRIORITIES = ['low', 'medium', 'high', 'critical'];

const SORTABLE = {
  name: 't.name',
  status: "FIELD(t.status,'todo','in_progress','review','completed')",
  priority: "FIELD(t.priority,'low','medium','high','critical')",
  due_date: 't.due_date',
  progress: 't.progress',
  created_at: 't.created_at',
  project: 'p.name',
};

const BASE_SELECT = `
  SELECT t.*,
    p.name AS project_name,
    p.client_id AS client_id,
    c.company_name AS client_name,
    u.name AS assignee_name,
    u.avatar_url AS assignee_avatar,
    (t.status <> 'completed' AND t.due_date IS NOT NULL AND t.due_date < CURDATE()) AS is_overdue
  FROM tasks t
  JOIN projects p ON p.id = t.project_id
  JOIN clients c ON c.id = p.client_id
  LEFT JOIN users u ON u.id = t.assigned_to
`;

function accessClause(user, args) {
  if (user.role === 'admin') return '';
  args.push(user.id, user.id, user.id);
  return `(t.assigned_to = ?
    OR p.manager_id = ?
    OR EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = ?))`;
}

async function list(params, user) {
  const {
    search, status, priority, project_id, assigned_to, overdue,
    due_before, due_after, sort = 'due_date', dir = 'asc', limit = 20, offset = 0,
  } = params;
  const where = [];
  const args = [];

  const acc = accessClause(user, args);
  if (acc) where.push(acc);

  if (search) {
    where.push('(t.name LIKE ? OR t.description LIKE ?)');
    args.push(`%${search}%`, `%${search}%`);
  }
  if (status) {
    where.push('t.status = ?');
    args.push(status);
  }
  if (priority) {
    where.push('t.priority = ?');
    args.push(priority);
  }
  if (project_id) {
    where.push('t.project_id = ?');
    args.push(project_id);
  }
  if (assigned_to) {
    where.push('t.assigned_to = ?');
    args.push(assigned_to);
  }
  if (overdue === 'true' || overdue === true) {
    where.push("t.status <> 'completed' AND t.due_date IS NOT NULL AND t.due_date < CURDATE()");
  }
  if (due_before) {
    where.push('t.due_date <= ?');
    args.push(due_before);
  }
  if (due_after) {
    where.push('t.due_date >= ?');
    args.push(due_after);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const orderSql = buildOrderBy(sort, dir, SORTABLE, 't.due_date');

  const rows = await query(
    `${BASE_SELECT} ${whereSql} ${orderSql}, t.id DESC LIMIT ? OFFSET ?`,
    [...args, Number(limit), Number(offset)]
  );
  const [{ total }] = await query(
    `SELECT COUNT(*) AS total FROM tasks t JOIN projects p ON p.id = t.project_id ${whereSql}`,
    args
  );
  return { rows, total };
}

async function getRaw(id) {
  const rows = await query(`${BASE_SELECT} WHERE t.id = ?`, [id]);
  if (!rows.length) throw ApiError.notFound('Task not found');
  return rows[0];
}

async function assertProjectAccess(projectId, user) {
  if (user.role === 'admin') return;
  const rows = await query(
    `SELECT 1 FROM projects p
      WHERE p.id = ? AND (p.manager_id = ?
        OR EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = ?))`,
    [projectId, user.id, user.id]
  );
  if (!rows.length) throw ApiError.forbidden('You do not have access to that project');
}

function canManage(task, user) {
  if (user.role === 'admin') return true;
  if (user.role === 'manager') return true; // project access already checked
  return false;
}

async function getById(id, user) {
  const task = await getRaw(id);
  if (user.role !== 'admin' && task.assigned_to !== user.id) {
    await assertProjectAccess(task.project_id, user);
  }
  const notes = await query(
    `SELECT n.*, u.name AS author_name FROM notes n LEFT JOIN users u ON u.id = n.created_by
      WHERE n.entity_type = 'task' AND n.entity_id = ? ORDER BY n.created_at DESC`,
    [id]
  );
  return { ...task, notes };
}

async function create(data, user) {
  const { name, project_id, assigned_to = null, priority = 'medium', status = 'todo',
    due_date = null, estimated_hours = 0, description = null, progress = 0 } = data;

  const proj = await query('SELECT id, name FROM projects WHERE id = ?', [project_id]);
  if (!proj.length) throw ApiError.badRequest('Selected project does not exist');
  await assertProjectAccess(project_id, user);

  if (assigned_to) {
    const u = await query('SELECT id FROM users WHERE id = ?', [assigned_to]);
    if (!u.length) throw ApiError.badRequest('Assigned user does not exist');
  }

  const result = await query(
    `INSERT INTO tasks (name, description, project_id, assigned_to, priority, status, due_date, estimated_hours, progress, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [name, description, project_id, assigned_to || null, priority, status, due_date || null,
      estimated_hours || 0, progress || 0, user.id]
  );

  await activity.log({
    userId: user.id,
    action: 'task.created',
    entityType: 'task',
    entityId: result.insertId,
    description: `${user.name} created task "${name}" on ${proj[0].name}`,
  });

  if (assigned_to && Number(assigned_to) !== user.id) {
    await notification.notify({
      userId: Number(assigned_to),
      type: 'task_assigned',
      title: 'New task assigned',
      message: `You were assigned "${name}"`,
      link: `/tasks?highlight=${result.insertId}`,
    });
  }

  return getById(result.insertId, user);
}

async function update(id, data, user) {
  const task = await getRaw(id);
  const isAssignee = task.assigned_to === user.id;

  let manager = false;
  if (user.role === 'admin') {
    manager = true;
  } else if (user.role === 'manager') {
    await assertProjectAccess(task.project_id, user);
    manager = true;
  } else if (!isAssignee) {
    await assertProjectAccess(task.project_id, user);
  }

  // Fields an assignee (non-manager) may change on their own task
  const selfFields = ['status', 'progress', 'actual_hours'];
  const managerFields = ['name', 'description', 'project_id', 'assigned_to', 'priority',
    'status', 'due_date', 'estimated_hours', 'actual_hours', 'progress'];
  const allowedKeys = manager ? managerFields : isAssignee ? selfFields : [];

  if (!allowedKeys.length) throw ApiError.forbidden('You cannot modify this task');

  const fields = [];
  const args = [];
  for (const key of allowedKeys) {
    if (data[key] !== undefined) {
      fields.push(`${key} = ?`);
      args.push(data[key] === '' ? null : data[key]);
    }
  }

  // Auto-complete progress semantics
  if (data.status === 'completed' && data.progress === undefined) {
    fields.push('progress = ?');
    args.push(100);
  }

  if (!fields.length) return getById(id, user);
  args.push(id);
  await query(`UPDATE tasks SET ${fields.join(', ')} WHERE id = ?`, args);

  if (data.status && data.status !== task.status) {
    await activity.log({
      userId: user.id,
      action: 'task.status_changed',
      entityType: 'task',
      entityId: id,
      description: `${user.name} moved task "${task.name}" from ${task.status} to ${data.status}`,
    });
  }
  if (data.assigned_to && Number(data.assigned_to) !== task.assigned_to && Number(data.assigned_to) !== user.id) {
    await notification.notify({
      userId: Number(data.assigned_to),
      type: 'task_assigned',
      title: 'New task assigned',
      message: `You were assigned "${task.name}"`,
      link: `/tasks?highlight=${id}`,
    });
  }

  return getById(id, user);
}

async function remove(id, user) {
  const task = await getRaw(id);
  if (user.role !== 'admin') {
    await assertProjectAccess(task.project_id, user);
    if (user.role === 'member') throw ApiError.forbidden('Only managers can delete tasks');
  }
  await query('DELETE FROM tasks WHERE id = ?', [id]);
}

module.exports = { list, getById, create, update, remove, STATUSES, PRIORITIES, canManage };
