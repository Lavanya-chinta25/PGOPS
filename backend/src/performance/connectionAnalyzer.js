import pg from 'pg';
import { getConnectionString } from '../environments/index.js';
import logger from '../api/middleware/logger.js';

const { Pool } = pg;
const pools = {};
const getPool = (env) => {
    if (!pools[env]) pools[env] = new Pool({ connectionString: getConnectionString(env) });
    return pools[env];
};

/**
 * Full breakdown of pg_stat_activity by state, client, and wait events.
 * @param {string} environment
 * @returns {Promise<{ summary, idleInTransaction, topClients, waitEvents, utilizationPct, recommendations }>}
 */
export const analyzeConnections = async (environment = 'dev') => {
    const pool = getPool(environment);
    const client = await pool.connect();

    try {
        // State summary
        const stateRes = await client.query(`
      SELECT state, COUNT(*) AS count
      FROM pg_stat_activity
      GROUP BY state
      ORDER BY count DESC
    `);

        // Max connections setting
        const maxConnRes = await client.query(`SHOW max_connections`);
        const maxConnections = parseInt(maxConnRes.rows[0].max_connections);

        // Total active
        const totalRes = await client.query(`SELECT COUNT(*) AS total FROM pg_stat_activity`);
        const total = parseInt(totalRes.rows[0].total);
        const utilizationPct = Math.round((total / maxConnections) * 100);

        // Idle-in-transaction > 5 minutes
        const idleRes = await client.query(`
      SELECT pid, usename, application_name, client_addr,
             EXTRACT(EPOCH FROM (now() - state_change))::int AS idle_seconds,
             LEFT(query, 200) AS query
      FROM pg_stat_activity
      WHERE state = 'idle in transaction'
        AND state_change < now() - interval '5 minutes'
      ORDER BY idle_seconds DESC
      LIMIT 10
    `);

        // Top clients by connection count
        const clientRes = await client.query(`
      SELECT client_addr, usename, COUNT(*) AS connections
      FROM pg_stat_activity
      WHERE client_addr IS NOT NULL
      GROUP BY client_addr, usename
      ORDER BY connections DESC
      LIMIT 10
    `);

        // Wait events
        const waitRes = await client.query(`
      SELECT wait_event_type, wait_event, COUNT(*) AS count
      FROM pg_stat_activity
      WHERE wait_event IS NOT NULL
      GROUP BY wait_event_type, wait_event
      ORDER BY count DESC
      LIMIT 10
    `);

        const summary = Object.fromEntries(stateRes.rows.map((r) => [r.state ?? 'null', parseInt(r.count)]));
        const idleInTransaction = idleRes.rows;
        const topClients = clientRes.rows;
        const waitEvents = waitRes.rows;

        const recommendations = [];
        if (utilizationPct > 80) {
            recommendations.push(`🚨 Connection utilization at ${utilizationPct}% — deploy pgBouncer immediately.`);
        } else if (utilizationPct > 60) {
            recommendations.push(`⚠️ Connection utilization at ${utilizationPct}% — consider pgBouncer for pooling.`);
        }
        if (idleInTransaction.length > 0) {
            recommendations.push(
                `${idleInTransaction.length} connection(s) idle-in-transaction >5min — check for uncommitted transactions.`
            );
        }
        if ((summary['idle'] ?? 0) > maxConnections * 0.4) {
            recommendations.push('More than 40% of connections are idle — reduce application connection pool size or use PgBouncer.');
        }

        return { summary, idleInTransaction, topClients, waitEvents, maxConnections, total, utilizationPct, recommendations, environment };
    } catch (err) {
        logger.error('Connection analyzer error', { environment, error: err.message });
        throw err;
    } finally {
        client.release();
    }
};

export default { analyzeConnections };
