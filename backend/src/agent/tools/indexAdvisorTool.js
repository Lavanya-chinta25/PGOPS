import { DynamicTool } from '@langchain/core/tools';
import { getIndexRecommendations } from '../../performance/indexAdvisor.js';
import logger from '../../api/middleware/logger.js';

export const indexAdvisorTool = new DynamicTool({
    name: 'index_advisor',
    description:
        'Finds missing indexes by analyzing tables with high sequential scan counts. ' +
        'Also finds unused indexes that waste write performance and storage. ' +
        'Input: environment name (dev|staging|prod) or leave empty for active environment.',
    func: async (input) => {
        const env = ['dev', 'staging', 'prod'].includes(input?.trim()) ? input.trim() : (process.env.ACTIVE_ENVIRONMENT || 'dev');
        try {
            const result = await getIndexRecommendations(env);

            let output = `## Index Advisor — ${env.toUpperCase()}\n\n`;

            if (result.missingIndexes.length === 0) {
                output += '✅ No tables with suspiciously high sequential scan counts.\n\n';
            } else {
                output += `### ⚠️ Tables Needing Indexes (${result.missingIndexes.length})\n`;
                result.missingIndexes.slice(0, 10).forEach((t) => {
                    output += `- **${t.table}** — ${t.seqScans} seq scans, ${t.liveRows.toLocaleString()} rows (${t.tableSize})\n`;
                    output += `  \`\`\`sql\n  ${t.suggestedSql}\n  \`\`\`\n`;
                });
            }

            if (result.unusedIndexes.length > 0) {
                output += `\n### 🗑️ Unused Indexes to Drop (${result.unusedIndexes.length})\n`;
                result.unusedIndexes.slice(0, 10).forEach((i) => {
                    output += `- **${i.index}** on ${i.table} (${i.size}, 0 scans)\n`;
                    output += `  \`\`\`sql\n  ${i.dropSql}\n  \`\`\`\n`;
                });
            }

            if (result.recommendations.length > 0) {
                output += `\n### 💡 Recommendations\n`;
                result.recommendations.forEach((r) => (output += `- ${r}\n`));
            }

            return output;
        } catch (err) {
            logger.error('indexAdvisorTool error', { error: err.message });
            return `Index advisor error for ${env}: ${err.message}. Is PostgreSQL running on the expected port?`;
        }
    },
});
