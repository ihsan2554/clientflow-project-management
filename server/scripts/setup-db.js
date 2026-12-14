/* eslint-disable no-console */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../config/env');

const SCHEMA_PATH = path.join(__dirname, '..', '..', 'database', 'schema.sql');

async function main() {
  const sql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  const conn = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
  });

  console.log(`[setup] applying schema from ${SCHEMA_PATH}`);
  await conn.query(sql);
  await conn.end();
  console.log('[setup] schema applied. Database "%s" is ready.', env.db.database);
  console.log('[setup] next: npm run db:seed');
}

main().catch((err) => {
  console.error('[setup] failed:', err.message);
  process.exit(1);
});
