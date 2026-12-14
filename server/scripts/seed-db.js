/* eslint-disable no-console */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../config/env');

const SEED_PATH = path.join(__dirname, '..', '..', 'database', 'seed.sql');
const DEMO_PASSWORD = 'password123';

async function main() {
  const sql = fs.readFileSync(SEED_PATH, 'utf8');

  const conn = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.database,
    multipleStatements: true,
  });

  console.log(`[seed] loading fixtures from ${SEED_PATH}`);
  await conn.query(sql);
  await conn.end();

  console.log('[seed] done. Demo accounts (password: %s):', DEMO_PASSWORD);
  console.log('       admin@example.com    (admin)');
  console.log('       manager@example.com  (manager)');
  console.log('       member@example.com   (team member)');
}

main().catch((err) => {
  console.error('[seed] failed:', err.message);
  process.exit(1);
});
