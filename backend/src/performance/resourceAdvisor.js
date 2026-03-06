import si from 'systeminformation';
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
 * Gathers system resource stats (CPU, memory, disk) and top PostgreSQL tables.
 * @param {string} environment
 */
export const getResourceStats = async (environment = 'dev') => {
    const [cpuLoad, memInfo, fsData, pgData] = await Promise.allSettled([
        si.currentLoad(),
        si.mem(),
        si.fsSize(),
        getTopPgTables(environment),
    ]);

    const cpu = cpuLoad.status === 'fulfilled'
        ? { usedPercent: Math.round(cpuLoad.value.currentLoad), cores: cpuLoad.value.cpus?.length ?? 0 }
        : { error: cpuLoad.reason?.message };

    const mem = memInfo.status === 'fulfilled'
        ? {
            totalGB: (memInfo.value.total / 1e9).toFixed(2),
            usedGB: (memInfo.value.used / 1e9).toFixed(2),
            usedPercent: Math.round((memInfo.value.used / memInfo.value.total) * 100),
            freeGB: (memInfo.value.free / 1e9).toFixed(2),
        }
        : { error: memInfo.reason?.message };

    const primaryFs = fsData.status === 'fulfilled'
        ? fsData.value.find((f) => f.mount === '/') ?? fsData.value[0]
        : null;

    const disk = primaryFs
        ? {
            mount: primaryFs.mount,
            totalGB: (primaryFs.size / 1e9).toFixed(2),
            usedGB: (primaryFs.used / 1e9).toFixed(2),
            usedPercent: Math.round((primaryFs.used / primaryFs.size) * 100),
            freeGB: ((primaryFs.size - primaryFs.used) / 1e9).toFixed(2),
        }
        : { error: fsData.reason?.message };

    const topTables = pgData.status === 'fulfilled' ? pgData.value : { error: pgData.reason?.message };

    const recommendations = [];
    if (cpu.usedPercent > 80) recommendations.push(`🔥 CPU at ${cpu.usedPercent}% — check for runaway queries.`);
    if (mem.usedPercent > 85) recommendations.push(`🧠 Memory at ${mem.usedPercent}% — adjust shared_buffers or add RAM.`);
    if (disk.usedPercent > 80) recommendations.push(`💾 Disk at ${disk.usedPercent}% — archive WAL or expand volume soon.`);

    return { system: { cpu, memory: mem, disk }, postgresql: { topTables }, recommendations, environment };
};

const getTopPgTables = async (environment) => {
    let pool;
    try {
        pool = getPool(environment);
    } catch {
        return { unavailable: true };
    }
    const client = await pool.connect();
    try {
        const res = await client.query(`
      SELECT
        schemaname,
        tablename,
        pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS total_size,
        pg_size_pretty(pg_relation_size(schemaname||'.'||tablename)) AS table_size,
        pg_size_pretty(pg_indexes_size(schemaname||'.'||tablename)) AS index_size
      FROM pg_tables
      WHERE schemaname NOT IN ('pg_catalog','information_schema')
      ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
      LIMIT 10
    `);
        return res.rows;
    } finally {
        client.release();
    }
};

export default { getResourceStats };
