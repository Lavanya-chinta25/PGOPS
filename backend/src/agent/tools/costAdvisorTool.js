import { DynamicTool } from '@langchain/core/tools';
import { getResourceStats } from '../../performance/resourceAdvisor.js';
import logger from '../../api/middleware/logger.js';

export const costAdvisorTool = new DynamicTool({
    name: 'resource_advisor',
    description:
        'Check system resource usage: CPU%, memory%, disk%. Also shows the top 10 largest PostgreSQL tables. ' +
        'Provides recommendations for optimization based on current utilization. ' +
        'Input: environment name (dev|staging|prod) or empty for active environment.',
    func: async (input) => {
        const env = ['dev', 'staging', 'prod'].includes(input?.trim()) ? input.trim() : (process.env.ACTIVE_ENVIRONMENT || 'dev');
        try {
            const result = await getResourceStats(env);
            const { cpu, memory: mem, disk } = result.system;

            let output = `## Resource Advisor — ${env.toUpperCase()}\n\n`;

            output += `### System Resources\n`;
            if (!cpu.error) output += `- **CPU:** ${cpu.usedPercent}% (${cpu.cores} cores)\n`;
            if (!mem.error) output += `- **Memory:** ${mem.usedGB}GB / ${mem.totalGB}GB (${mem.usedPercent}%)\n`;
            if (!disk.error) output += `- **Disk** (${disk.mount}): ${disk.usedGB}GB / ${disk.totalGB}GB (${disk.usedPercent}%)\n`;

            if (!result.postgresql.topTables?.error && result.postgresql.topTables?.length > 0) {
                output += `\n### Top 10 Largest PostgreSQL Tables\n`;
                result.postgresql.topTables.forEach((t, i) => {
                    output += `${i + 1}. \`${t.schemaname}.${t.tablename}\` — ${t.total_size} (table: ${t.table_size}, indexes: ${t.index_size})\n`;
                });
            }

            if (result.recommendations.length > 0) {
                output += `\n### 💡 Recommendations\n`;
                result.recommendations.forEach((r) => (output += `- ${r}\n`));
            } else {
                output += `\n✅ System resources within healthy thresholds.\n`;
            }

            return output;
        } catch (err) {
            logger.error('costAdvisorTool error', { error: err.message });
            return `Resource advisor error: ${err.message}`;
        }
    },
});
