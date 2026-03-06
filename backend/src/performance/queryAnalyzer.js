import pg from 'pg';
import { getConnectionString } from '../environments/index.js';
import logger from '../api/middleware/logger.js';

const { Pool } = pg;
const pools = {};

const getPool = (environment = 'dev') => {
    if (!pools[environment]) {
        pools[environment] = new Pool({ connectionString: getConnectionString(environment) });
    }
    return pools[environment];
};

/**
 * Runs EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) on a SQL statement.
 * Parses the plan to flag sequential scans, high-cost nodes, and missing indexes.
 *
 * @param {string} sql - SQL query to analyze
 * @param {string} environment - Target environment
 * @returns {Promise<{ plan, totalCost, executionTimeMs, recommendations, warnings }>}
 */
export const analyzeQuery = async (sql, environment = 'dev') => {
    const pool = getPool(environment);
    const client = await pool.connect();

    try {
        // Only allow safe queries for EXPLAIN
        const upper = sql.trim().toUpperCase();
        if (!upper.startsWith('SELECT') && !upper.startsWith('WITH')) {
            return { error: 'Only SELECT and CTE queries can be analyzed.' };
        }

        const res = await client.query(`EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${sql}`);
        const plan = res.rows[0]['QUERY PLAN'][0];
        const root = plan['Plan'];

        const recommendations = [];
        const warnings = [];
        const totalCost = root['Total Cost'];
        const executionTimeMs = plan['Execution Time'];
        const planningTimeMs = plan['Planning Time'];

        // Walk plan tree to find issues
        const walkNode = (node, depth = 0) => {
            const nodeType = node['Node Type'];
            const rows = node['Actual Rows'] ?? node['Plan Rows'];
            const cost = node['Total Cost'];
            const relation = node['Relation Name'];

            if (nodeType === 'Seq Scan' && rows > 1000) {
                warnings.push(`Sequential scan on "${relation}" (${rows} rows, cost=${cost.toFixed(1)})`);
                if (node['Filter']) {
                    recommendations.push(
                        `Consider index on "${relation}" for filter: ${node['Filter']}`
                    );
                }
            }

            if (nodeType === 'Hash Join' && cost > 10000) {
                warnings.push(`Expensive Hash Join (cost=${cost.toFixed(1)}) — check join conditions`);
            }

            if (node['Plans']) {
                node['Plans'].forEach((child) => walkNode(child, depth + 1));
            }
        };

        walkNode(root);

        if (totalCost > 100000) {
            warnings.push(`Very high total cost: ${totalCost.toFixed(0)} — query may benefit from rewriting`);
        }

        if (executionTimeMs > 1000) {
            recommendations.push(`Query took ${executionTimeMs.toFixed(0)}ms — target < 100ms for OLTP`);
        }

        return {
            plan: root,
            totalCost,
            executionTimeMs,
            planningTimeMs,
            recommendations,
            warnings,
        };
    } catch (err) {
        logger.error('Query analyzer error', { error: err.message });
        return { error: err.message };
    } finally {
        client.release();
    }
};

export default { analyzeQuery };
