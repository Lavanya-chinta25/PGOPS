import { DynamicTool } from '@langchain/core/tools';
import { getVacuumRecommendations } from '../../performance/vacuumAnalyzer.js';
import logger from '../../api/middleware/logger.js';

export const vacuumAdvisorTool = new DynamicTool({
    name: 'vacuum_advisor',
    description:
        'Check which tables need VACUUM or VACUUM ANALYZE based on dead tuple counts. ' +
        'Also reviews autovacuum configuration and provides VACUUM SQL for immediate use. ' +
        'Input: environment name (dev|staging|prod) or empty for active environment.',
    func: async (input) => {
        const env = ['dev', 'staging', 'prod'].includes(input?.trim()) ? input.trim() : (process.env.ACTIVE_ENVIRONMENT || 'dev');
        try {
            const result = await getVacuumRecommendations(env);
            let output = `## Vacuum Advisor — ${env.toUpperCase()}\n\n`;

            if (result.tablesNeedingVacuum.length === 0) {
                output += '✅ All tables have acceptable dead tuple levels.\n';
            } else {
                output += `### Tables Needing VACUUM (${result.tablesNeedingVacuum.length})\n\n`;
                result.tablesNeedingVacuum.forEach((t) => {
                    const urgencyEmoji = { high: '🔴', medium: '🟠', low: '🟡' }[t.urgency];
                    output += `${urgencyEmoji} **${t.table}**\n`;
                    output += `  - Dead tuples: ${t.deadTuples.toLocaleString()} (${t.deadPercent}%)\n`;
                    output += `  - Last autovacuum: ${t.lastAutovacuum ? new Date(t.lastAutovacuum).toLocaleString() : 'Never'}\n`;
                    output += `  - Size: ${t.tableSize}\n`;
                    output += `  \`\`\`sql\n  ${t.sql}\n  \`\`\`\n\n`;
                });
            }

            if (result.recommendations.length > 0) {
                output += `### 💡 Recommendations\n`;
                result.recommendations.forEach((r) => (output += `- ${r}\n`));
            }

            output += `\n### Autovacuum Settings\n`;
            for (const [k, v] of Object.entries(result.autovacuumSettings)) {
                output += `- \`${k}\` = \`${v}\`\n`;
            }

            return output;
        } catch (err) {
            logger.error('vacuumAdvisorTool error', { error: err.message });
            return `Vacuum advisor error for ${env}: ${err.message}`;
        }
    },
});
