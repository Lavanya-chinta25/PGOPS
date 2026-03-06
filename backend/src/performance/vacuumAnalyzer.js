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
 * Finds tables with high dead tuple counts that need VACUUM.
 * @param {string} environment
 * @returns {Promise<{ tablesNeedingVacuum, recommendations }>}
 */
export const getVacuumRecommendations = async (environment = 'dev') => {
    const pool = getPool(environment);
    const client = await pool.connect();

    try {
        const res = await client.query(`
      SELECT
        schemaname,
        relname                    AS table_name,
        n_dead_tup                 AS dead_tuples,
        n_live_tup                 AS live_tuples,
        ROUND(
          n_dead_tup * 100.0 / NULLIF(n_live_tup + n_dead_tup, 0), 2
        )                          AS dead_pct,
        last_vacuum,
        last_autovacuum,
        last_analyze,
        last_autoanalyze,
        autovacuum_count,
        pg_size_pretty(pg_relation_size(schemaname||'.'||relname)) AS table_size
      FROM pg_stat_user_tables
      WHERE n_dead_tup > 1000
        OR (n_dead_tup * 100.0 / NULLIF(n_live_tup + n_dead_tup, 0)) > 5
      ORDER BY n_dead_tup DESC
      LIMIT 20
    `);

        // Autovacuum settings
        const autoRows = await client.query(`
      SELECT name, setting, unit FROM pg_settings
      WHERE name IN (
        'autovacuum_vacuum_scale_factor',
        'autovacuum_analyze_scale_factor',
        'autovacuum_vacuum_threshold',
        'autovacuum_max_workers',
        'autovacuum_naptime'
      )
    `);

        const autovacuumSettings = Object.fromEntries(
            autoRows.rows.map((r) => [r.name, `${r.setting}${r.unit ?? ''}`])
        );

        const tablesNeedingVacuum = res.rows.map((row) => {
            const daysSinceVacuum = row.last_autovacuum
                ? Math.floor((Date.now() - new Date(row.last_autovacuum)) / 86400000)
                : null;

            return {
                table: `${row.schemaname}.${row.table_name}`,
                deadTuples: parseInt(row.dead_tuples),
                liveTuples: parseInt(row.live_tuples),
                deadPercent: parseFloat(row.dead_pct) || 0,
                lastVacuum: row.last_vacuum,
                lastAutovacuum: row.last_autovacuum,
                lastAnalyze: row.last_analyze,
                daysSinceVacuum,
                tableSize: row.table_size,
                urgency: parseFloat(row.dead_pct) > 20 ? 'high' : parseFloat(row.dead_pct) > 10 ? 'medium' : 'low',
                sql: `VACUUM (ANALYZE, VERBOSE) ${row.schemaname}.${row.table_name};`,
            };
        });

        const highUrgency = tablesNeedingVacuum.filter((t) => t.urgency === 'high').length;
        const recommendations = [];

        if (highUrgency > 0) {
            recommendations.push(`⚠️ ${highUrgency} table(s) have >20% dead tuples — run VACUUM ANALYZE immediately.`);
        }
        if (tablesNeedingVacuum.some((t) => t.daysSinceVacuum === null || t.daysSinceVacuum > 7)) {
            recommendations.push('Some tables have not been vacuumed in over 7 days — check autovacuum configuration.');
        }
        if (parseFloat(autovacuumSettings['autovacuum_vacuum_scale_factor']) > 0.1) {
            recommendations.push(
                `autovacuum_vacuum_scale_factor=${autovacuumSettings['autovacuum_vacuum_scale_factor']} — consider lowering to 0.02-0.05 for large tables.`
            );
        }

        return { tablesNeedingVacuum, autovacuumSettings, recommendations, environment };
    } catch (err) {
        logger.error('Vacuum analyzer error', { environment, error: err.message });
        throw err;
    } finally {
        client.release();
    }
};

export default { getVacuumRecommendations };
