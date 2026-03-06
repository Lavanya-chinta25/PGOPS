import { DynamicTool } from '@langchain/core/tools';
import axios from 'axios';
import config from '../../config/index.js';
import logger from '../../api/middleware/logger.js';

/**
 * Formats Prometheus metric results into a readable string.
 * @param {object} data - Prometheus API response data
 * @returns {string}
 */
const formatMetrics = (data) => {
    if (data.resultType === 'vector') {
        if (data.result.length === 0) return 'No metrics found for this query.';
        return data.result
            .map((item) => {
                const labels = JSON.stringify(item.metric);
                const [timestamp, value] = item.value;
                const time = new Date(timestamp * 1000).toISOString();
                return `Labels: ${labels}\nValue: ${value} @ ${time}`;
            })
            .join('\n\n');
    }

    if (data.resultType === 'matrix') {
        if (data.result.length === 0) return 'No range data found for this query.';
        return data.result
            .map((item) => {
                const labels = JSON.stringify(item.metric);
                const points = item.values
                    .slice(-5) // Last 5 data points to save tokens
                    .map(([ts, val]) => `  ${new Date(ts * 1000).toISOString()}: ${val}`)
                    .join('\n');
                return `Labels: ${labels}\nLast 5 data points:\n${points}`;
            })
            .join('\n\n');
    }

    return JSON.stringify(data, null, 2);
};

/**
 * Prometheus tool for querying infrastructure metrics.
 * Supports instant queries and range queries via the Prometheus HTTP API.
 *
 * Input format (JSON string):
 * - Instant: { "query": "up", "type": "instant" }
 * - Range:   { "query": "rate(http_requests_total[5m])", "type": "range", "start": "2024-01-01T00:00:00Z", "end": "2024-01-01T01:00:00Z", "step": "60" }
 */
export const prometheusTool = new DynamicTool({
    name: 'prometheus_query',
    description:
        'Query Prometheus metrics for CPU usage, memory, PostgreSQL connections, transaction rates, and system health. Input must be a JSON string with fields: "query" (required, PromQL string), "type" ("instant" or "range"), and optionally "start", "end", "step" for range queries.',
    func: async (input) => {
        try {
            let params;
            try {
                params = JSON.parse(input);
            } catch {
                // If it's not JSON, treat it as a plain PromQL query string
                params = { query: input, type: 'instant' };
            }

            const { query, type = 'instant', start, end, step = '60' } = params;

            if (!query || typeof query !== 'string') {
                return 'Error: "query" field is required and must be a PromQL string.';
            }

            const baseUrl = config.prometheus.url;
            logger.info('Querying Prometheus', { query, type });

            let response;
            if (type === 'range') {
                const endTime = end || new Date().toISOString();
                const startTime = start || new Date(Date.now() - 3600000).toISOString();

                response = await axios.get(`${baseUrl}/api/v1/query_range`, {
                    params: { query, start: startTime, end: endTime, step },
                    timeout: 10000,
                });
            } else {
                response = await axios.get(`${baseUrl}/api/v1/query`, {
                    params: { query },
                    timeout: 10000,
                });
            }

            if (response.data.status !== 'success') {
                return `Prometheus returned non-success status: ${response.data.status}. Error: ${response.data.error || 'unknown'}`;
            }

            return formatMetrics(response.data.data);
        } catch (err) {
            if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
                return `Prometheus connection error: Cannot reach Prometheus at ${config.prometheus.url}. Is it running?`;
            }
            logger.error('Prometheus tool error', { error: err.message });
            return `Prometheus Error: ${err.message}`;
        }
    },
});

export default prometheusTool;
