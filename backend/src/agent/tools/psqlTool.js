import { DynamicTool } from '@langchain/core/tools';
import pg from 'pg';
import config from '../../config/index.js';
import logger from '../../api/middleware/logger.js';

const { Pool } = pg;

// Blocked SQL keywords for safety
const BLOCKED_KEYWORDS = [
    'INSERT',
    'UPDATE',
    'DELETE',
    'DROP',
    'CREATE',
    'ALTER',
    'TRUNCATE',
    'GRANT',
    'REVOKE',
    'EXECUTE',
    'CALL',
    'DO',
    'COPY',
    'VACUUM',
    'REINDEX',
    'CLUSTER',
];

let pool = null;

/**
 * Lazily initialise the PostgreSQL connection pool.
 * @returns {pg.Pool}
 */
const getPool = () => {
    if (!pool) {
        pool = new Pool({
            connectionString: config.postgres.connectionString,
            connectionTimeoutMillis: 10000,
            max: 5,
        });
        pool.on('error', (err) => {
            logger.error('PostgreSQL pool error', { error: err.message });
        });
    }
    return pool;
};

/**
 * Validates that the SQL query is read-only.
 * @param {string} query
 * @throws {Error} if query contains blocked keywords
 */
const validateReadOnly = (query) => {
    const upperQuery = query.toUpperCase().trim();
    for (const keyword of BLOCKED_KEYWORDS) {
        // Check for keyword as a whole word
        const regex = new RegExp(`\\b${keyword}\\b`);
        if (regex.test(upperQuery)) {
            throw new Error(
                `Blocked: '${keyword}' is not permitted. Only SELECT, EXPLAIN, and SHOW queries are allowed.`
            );
        }
    }
};

/**
 * PostgreSQL tool for executing read-only queries.
 * Only SELECT, EXPLAIN, and SHOW statements are permitted.
 */
export const psqlTool = new DynamicTool({
    name: 'postgresql_query',
    description:
        'Execute read-only PostgreSQL queries to inspect database state, running queries, table sizes, locks, and performance stats. Only SELECT, EXPLAIN, and SHOW statements are allowed. Input should be a valid PostgreSQL query string.',
    func: async (query) => {
        try {
            // Validate input
            if (!query || typeof query !== 'string' || query.trim().length === 0) {
                return 'Error: Query must be a non-empty string.';
            }

            validateReadOnly(query);

            logger.info('Executing PostgreSQL query', { query: query.substring(0, 200) });

            const client = await getPool().connect();
            try {
                const result = await client.query(query);
                const rows = result.rows;

                if (rows.length === 0) {
                    return 'Query executed successfully. No rows returned.';
                }

                // Format as JSON for the LLM
                const output = {
                    rowCount: result.rowCount,
                    columns: result.fields.map((f) => f.name),
                    rows: rows.slice(0, 100), // Limit to 100 rows to avoid token overflow
                };

                return JSON.stringify(output, null, 2);
            } finally {
                client.release();
            }
        } catch (err) {
            logger.error('PostgreSQL tool error', { error: err.message });
            return `PostgreSQL Error: ${err.message}`;
        }
    },
});

export default psqlTool;
