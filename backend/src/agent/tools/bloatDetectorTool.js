import { DynamicTool } from '@langchain/core/tools';
import pg from 'pg';
import { getConnectionString } from '../../environments/index.js';
import logger from '../../api/middleware/logger.js';

const { Pool } = pg;
const pools = {};
const getPool = (env) => {
    if (!pools[env]) pools[env] = new Pool({ connectionString: getConnectionString(env) });
    return pools[env];
};

export const bloatDetectorTool = new DynamicTool({
    name: 'bloat_detector',
    description:
        'Detect table and index bloat using dead tuple ratios and pg_class sizes. ' +
        'Returns top 10 bloated objects with estimated wasted MB and cleanup SQL. ' +
        'Input: environment name (dev|staging|prod) or empty for active environment.',
    func: async (input) => {
        const env = ['dev', 'staging', 'prod'].includes(input?.trim()) ? input.trim() : (process.env.ACTIVE_ENVIRONMENT || 'dev');
        const pool = getPool(env);
        const client = await pool.connect();

        try {
            const res = await client.query(`
        SELECT
          schemaname,
          relname AS table_name,
          n_dead_tup,
          n_live_tup,
          ROUND(n_dead_tup * 100.0 / NULLIF(n_live_tup + n_dead_tup, 0), 2) AS dead_pct,
          pg_size_pretty(pg_relation_size(schemaname||'.'||relname)) AS table_size,
          pg_relation_size(schemaname||'.'||relname) AS raw_bytes
        FROM pg_stat_user_tables
        WHERE n_dead_tup > 500
        ORDER BY n_dead_tup DESC
        LIMIT 10
      `);

            // Estimate wasted space: dead_pct of total table size
            const bloated = res.rows.map((r) => {
                const wastedBytes = (r.raw_bytes * (parseFloat(r.dead_pct) / 100)) || 0;
                return {
                    table: `${r.schemaname}.${r.table_name}`,
                    deadTuples: parseInt(r.n_dead_tup),
                    deadPercent: parseFloat(r.dead_pct) || 0,
                    tableSize: r.table_size,
                    wastedMB: (wastedBytes / 1e6).toFixed(2),
                    vacuumSql: `VACUUM (ANALYZE, VERBOSE) ${r.schemaname}.${r.table_name};`,
                };
            });

            const totalWastedMB = bloated.reduce((sum, t) => sum + parseFloat(t.wastedMB), 0).toFixed(2);

            let output = `## Bloat Detector — ${env.toUpperCase()}\n\n`;
            output += `**Estimated total wasted space:** ~${totalWastedMB} MB\n\n`;

            if (bloated.length === 0) {
                output += '✅ No significant bloat detected.\n';
            } else {
                output += `### Top Bloated Tables\n\n`;
                bloated.forEach((t, i) => {
                    output += `${i + 1}. **${t.table}** — ${t.deadPercent}% dead (${t.deadTuples.toLocaleString()} tuples, ~${t.wastedMB}MB wasted)\n`;
                    output += `   \`\`\`sql\n   ${t.vacuumSql}\n   \`\`\`\n`;
                });

                output += `\n### 💡 Recommendations\n`;
                if (parseFloat(totalWastedMB) > 500) {
                    output += `- 🔴 Over 500MB wasted — run VACUUM ANALYZE on top tables immediately.\n`;
                }
                output += `- After VACUUM, run \`REINDEX CONCURRENTLY\` if table was rebuilt.\n`;
                output += `- Lower \`autovacuum_vacuum_scale_factor\` to 0.02 for large tables.\n`;
            }

            return output;
        } catch (err) {
            logger.error('bloatDetectorTool error', { error: err.message });
            return `Bloat detector error for ${env}: ${err.message}`;
        } finally {
            client.release();
        }
    },
});
