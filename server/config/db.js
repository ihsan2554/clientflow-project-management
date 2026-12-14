const mysql = require('mysql2/promise');
const env = require('./env');

/**
 * Shared connection pool. All services import { query } / { pool } from here.
 * We use pool.query (escaped parameters) rather than prepared statements so
 * that dynamic filter builders and LIMIT/OFFSET work consistently. All user
 * input is still passed via `?` placeholders and escaped by mysql2.
 */
const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true,
  decimalNumbers: true,
  multipleStatements: false,
});

/**
 * Run a parameterised query and return the rows.
 * @param {string} sql
 * @param {Array} params
 */
async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

/**
 * Run work inside a single transaction. `conn.query` is available inside.
 * @param {(conn: import('mysql2/promise').PoolConnection) => Promise<any>} work
 */
async function transaction(work) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { pool, query, transaction };
