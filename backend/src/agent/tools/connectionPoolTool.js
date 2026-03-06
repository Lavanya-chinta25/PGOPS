import { DynamicTool } from '@langchain/core/tools';
import { analyzeConnections } from '../../performance/connectionAnalyzer.js';
import logger from '../../api/middleware/logger.js';

export const connectionPoolTool = new DynamicTool({
    name: 'connection_pool_analysis',
    description:
        'Analyze PostgreSQL connection pool health. Shows active/idle/waiting connection counts, ' +
        'utilization percentage, idle-in-transaction sessions, and top clients. ' +
        'Input: environment name (dev|staging|prod) or empty for active environment.',
    func: async (input) => {
        const env = ['dev', 'staging', 'prod'].includes(input?.trim()) ? input.trim() : (process.env.ACTIVE_ENVIRONMENT || 'dev');
        try {
            const result = await analyzeConnections(env);

            let output = `## Connection Pool Analysis — ${env.toUpperCase()}\n\n`;
            output += `- **Total connections:** ${result.total} / ${result.maxConnections} (${result.utilizationPct}%)\n\n`;

            output += `### By State\n`;
            for (const [state, count] of Object.entries(result.summary)) {
                output += `- \`${state}\`: ${count}\n`;
            }

            if (result.idleInTransaction.length > 0) {
                output += `\n### ⚠️ Idle-in-Transaction (>${result.idleInTransaction.length} session(s) > 5min)\n`;
                result.idleInTransaction.slice(0, 5).forEach((s) => {
                    output += `- PID ${s.pid} | User: ${s.usename} | Idle: ${Math.round(s.idle_seconds / 60)}min\n`;
                    output += `  Query: \`${s.query?.substring(0, 100)}...\`\n`;
                });
            }

            if (result.topClients.length > 0) {
                output += `\n### Top Clients\n`;
                result.topClients.forEach((c) => {
                    output += `- \`${c.client_addr}\` (${c.usename}): ${c.connections} connections\n`;
                });
            }

            if (result.recommendations.length > 0) {
                output += `\n### 💡 Recommendations\n`;
                result.recommendations.forEach((r) => (output += `- ${r}\n`));
            }

            return output;
        } catch (err) {
            logger.error('connectionPoolTool error', { error: err.message });
            return `Connection pool analysis error for ${env}: ${err.message}`;
        }
    },
});
