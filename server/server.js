const app = require('./app');
const env = require('./config/env');
const { pool } = require('./config/db');
const scheduler = require('./services/scheduler.service');

async function start() {
  try {
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();
    // eslint-disable-next-line no-console
    console.log(`[db] connected to ${env.db.database}@${env.db.host}:${env.db.port}`);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[db] connection failed:', err.message);
    console.error('     Check server/.env and that MySQL is running, then `npm run db:setup`.');
    process.exit(1);
  }

  app.listen(env.port, () => {
    // eslint-disable-next-line no-console
    console.log(`[server] API listening on http://localhost:${env.port}/api (${env.nodeEnv})`);
  });

  if (env.nodeEnv !== 'test') {
    scheduler.start();
  }
}

start();

process.on('unhandledRejection', (reason) => {
  // eslint-disable-next-line no-console
  console.error('[unhandledRejection]', reason);
});
