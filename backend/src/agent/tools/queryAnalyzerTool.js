import { DynamicTool } from '@langchain/core/tools';
import { analyzeQuery } from '../../performance/queryAnalyzer.js';
import logger from '../../api/middleware/logger.js';

export const queryAnalyzerTool = new DynamicTool({
    name: 'query_analyzer',
    description:
        'Run EXPLAIN (ANALYZE, BUFFERS) on a SQL SELECT query to find performance issues. ' +
        'Returns the query plan, total cost, execution time, and specific recommendations. ' +
        'Input format: "SELECT ... | env" where env is dev|staging|prod (optional, defaults to active env). ' +
        'Example: "SELECT * FROM orders WHERE status = \'pending\' | dev"',
    func: async (input) => {
        try {
            const parts = input.split('|');
            const sql = parts[0].trim();
            const env = ['dev', 'staging', 'prod'].includes(parts[1]?.trim()) ? parts[1].trim() : (process.env.ACTIVE_ENVIRONMENT || 'dev');

            if (!sql) return 'Error: Please provide a SQL query to analyze.';

            const result = await analyzeQuery(sql, env);

            if (result.error) return `Query analysis error: ${result.error}`;

            let output = `## Query Analyzer — ${env.toUpperCase()}\n\n`;
            output += `- **Total Cost:** ${result.totalCost?.toFixed(2)}\n`;
            output += `- **Execution Time:** ${result.executionTimeMs?.toFixed(2)}ms\n`;
            output += `- **Planning Time:** ${result.planningTimeMs?.toFixed(2)}ms\n\n`;

            if (result.warnings.length > 0) {
                output += `### ⚠️ Warnings\n`;
                result.warnings.forEach((w) => (output += `- ${w}\n`));
            }
            if (result.recommendations.length > 0) {
                output += `\n### 💡 Recommendations\n`;
                result.recommendations.forEach((r) => (output += `- ${r}\n`));
            }
            if (result.warnings.length === 0 && result.recommendations.length === 0) {
                output += '✅ Query plan looks healthy.\n';
            }

            return output;
        } catch (err) {
            logger.error('queryAnalyzerTool error', { error: err.message });
            return `Query analyzer error: ${err.message}`;
        }
    },
});
