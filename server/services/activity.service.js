const { query } = require('../config/db');

/**
 * Record an activity log entry. Never throws to the caller - logging must not
 * break the primary operation.
 * @param {object} opts
 * @param {number|null} opts.userId
 * @param {string} opts.action        e.g. 'project.created'
 * @param {string} [opts.entityType]  e.g. 'project'
 * @param {number} [opts.entityId]
 * @param {string} opts.description   human readable sentence
 * @param {object} [opts.meta]
 * @param {import('mysql2/promise').PoolConnection} [conn]  optional txn connection
 */
async function log({ userId = null, action, entityType = null, entityId = null, description, meta = null }, conn) {
  const runner = conn || { query };
  try {
    await runner.query(
      `INSERT INTO activities (user_id, action, entity_type, entity_id, description, meta)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, action, entityType, entityId, description, meta ? JSON.stringify(meta) : null]
    );
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[activity] failed to log activity:', err.message);
  }
}

/**
 * List activities with optional filters + pagination.
 */
async function list({ limit = 20, offset = 0, entityType, entityId, userId } = {}) {
  const where = [];
  const params = [];
  if (entityType) {
    where.push('a.entity_type = ?');
    params.push(entityType);
  }
  if (entityId) {
    where.push('a.entity_id = ?');
    params.push(entityId);
  }
  if (userId) {
    where.push('a.user_id = ?');
    params.push(userId);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const rows = await query(
    `SELECT a.*, u.name AS user_name, u.avatar_url AS user_avatar
       FROM activities a
       LEFT JOIN users u ON u.id = a.user_id
       ${whereSql}
       ORDER BY a.created_at DESC
       LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  const [{ total }] = await query(
    `SELECT COUNT(*) AS total FROM activities a ${whereSql}`,
    params
  );

  return { rows, total };
}

module.exports = { log, list };
