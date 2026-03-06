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
 * Analyses pg_stat_user_tables and pg_stat_statements to find missing indexes.
 * Also returns unused indexes that are candidates for removal.
 *
 * @param {string} environment
 * @returns {Promise<{ missingIndexes, unusedIndexes, recommendations }>}
 */
export const getIndexRecommendations = async (environment = 'dev') => {
    const pool = getPool(environment);
    const client = await pool.connect();

    try {
        // Tables with high sequential scan counts and significant row counts
        const missingRes = await client.query(`
      SELECT
        schemaname,
        relname                           AS table_name,
        seq_scan,
        n_live_tup                        AS live_rows,
        seq_tup_read,
        idx_scan,
        pg_size_pretty(pg_relation_size(schemaname||'.'||relname)) AS table_size
      FROM pg_stat_user_tables
      WHERE seq_scan > 10
        AND n_live_tup > 1000
        AND schemaname NOT IN ('pg_catalog','information_schema')
      ORDER BY seq_scan DESC
      LIMIT 20
    `);

        // Unused indexes (never scanned)
        const unusedRes = await client.query(`
      SELECT
        schemaname,
        tablename,
        indexname,
        idx_scan,
        pg_size_pretty(pg_relation_size(indexrelid)) AS index_size
      FROM pg_stat_user_indexes
      WHERE idx_scan = 0
        AND schemaname NOT IN ('pg_catalog','information_schema')
        AND indexname NOT LIKE '%_pkey'
      ORDER BY pg_relation_size(indexrelid) DESC
      LIMIT 20
    `);

        const missingIndexes = missingRes.rows.map((row) => ({
            table: `${row.schemaname}.${row.table_name}`,
            seqScans: parseInt(row.seq_scan),
            liveRows: parseInt(row.live_rows),
            tableSize: row.table_size,
            suggestedSql: `CREATE INDEX CONCURRENTLY idx_${row.table_name}_<column> ON ${row.schemaname}.${row.table_name} (<column>);`,
        }));

        const unusedIndexes = unusedRes.rows.map((row) => ({
            index: row.indexname,
            table: `${row.schemaname}.${row.tablename}`,
            scans: parseInt(row.idx_scan),
            size: row.index_size,
            dropSql: `DROP INDEX CONCURRENTLY ${row.schemaname}.${row.indexname};`,
        }));

        const recommendations = [];
        if (missingIndexes.length > 0) {
            recommendations.push(`Add indexes to ${missingIndexes.length} table(s) with high sequential scan counts.`);
            recommendations.push('Use CREATE INDEX CONCURRENTLY to avoid locking during index creation.');
        }
        if (unusedIndexes.length > 0) {
            recommendations.push(`Remove ${unusedIndexes.length} unused index(es) to reduce write overhead and storage.`);
        }

        return { missingIndexes, unusedIndexes, recommendations, environment };
    } catch (err) {
        logger.error('Index advisor error', { environment, error: err.message });
        throw err;
    } finally {
        client.release();
    }
};

export default { getIndexRecommendations };
