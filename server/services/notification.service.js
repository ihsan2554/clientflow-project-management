const { query } = require('../config/db');

/**
 * Create a notification for a user. Swallows errors.
 */
async function notify({ userId, type, title, message, link = null }, conn) {
  const runner = conn || { query };
  if (!userId) return;
  try {
    await runner.query(
      `INSERT INTO notifications (user_id, type, title, message, link)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, type, title, message, link]
    );
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[notification] failed:', err.message);
  }
}

async function listForUser(userId, { onlyUnread = false, limit = 30 } = {}) {
  const where = ['user_id = ?'];
  const params = [userId];
  if (onlyUnread) where.push('is_read = 0');
  const rows = await query(
    `SELECT * FROM notifications WHERE ${where.join(' AND ')}
     ORDER BY created_at DESC LIMIT ?`,
    [...params, Number(limit)]
  );
  const [{ unread }] = await query(
    'SELECT COUNT(*) AS unread FROM notifications WHERE user_id = ? AND is_read = 0',
    [userId]
  );
  return { rows, unread };
}

async function markRead(id, userId) {
  const result = await query(
    'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
    [id, userId]
  );
  return result.affectedRows > 0;
}

async function markAllRead(userId) {
  await query('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0', [userId]);
}

module.exports = { notify, listForUser, markRead, markAllRead };
