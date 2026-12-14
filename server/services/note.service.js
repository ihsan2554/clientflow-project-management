const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');
const activity = require('./activity.service');

const ENTITIES = ['client', 'project', 'task'];

async function list({ entity_type, entity_id }) {
  const where = [];
  const args = [];
  if (entity_type) {
    where.push('n.entity_type = ?');
    args.push(entity_type);
  }
  if (entity_id) {
    where.push('n.entity_id = ?');
    args.push(entity_id);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  return query(
    `SELECT n.*, u.name AS author_name, u.avatar_url AS author_avatar
       FROM notes n LEFT JOIN users u ON u.id = n.created_by
       ${whereSql}
       ORDER BY n.created_at DESC`,
    args
  );
}

async function create({ entity_type, entity_id, body }, user) {
  if (!ENTITIES.includes(entity_type)) throw ApiError.badRequest('Invalid note target');

  const table = { client: 'clients', project: 'projects', task: 'tasks' }[entity_type];
  const exists = await query(`SELECT id FROM ${table} WHERE id = ?`, [entity_id]);
  if (!exists.length) throw ApiError.badRequest(`That ${entity_type} does not exist`);

  const result = await query(
    'INSERT INTO notes (entity_type, entity_id, body, created_by) VALUES (?, ?, ?, ?)',
    [entity_type, entity_id, body, user.id]
  );

  await activity.log({
    userId: user.id,
    action: 'note.added',
    entityType: entity_type,
    entityId: Number(entity_id),
    description: `${user.name} added a note`,
  });

  const rows = await query(
    `SELECT n.*, u.name AS author_name FROM notes n LEFT JOIN users u ON u.id = n.created_by WHERE n.id = ?`,
    [result.insertId]
  );
  return rows[0];
}

async function remove(id, user) {
  const rows = await query('SELECT * FROM notes WHERE id = ?', [id]);
  if (!rows.length) throw ApiError.notFound('Note not found');
  const note = rows[0];
  if (user.role === 'member' && note.created_by !== user.id) {
    throw ApiError.forbidden('You can only delete your own notes');
  }
  await query('DELETE FROM notes WHERE id = ?', [id]);
}

module.exports = { list, create, remove, ENTITIES };
