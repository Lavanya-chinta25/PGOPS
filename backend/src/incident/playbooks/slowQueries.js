export default {
    id: 'slowQueries',
    name: 'Slow Query Performance',
    triggers: ['perf_slow_queries_avg', 'perf_long_queries', 'perf_cache_hit'],
    rcaTemplate: 'Slow queries detected — avg {{avg}}ms, {{count}} queries >1s',
    steps: [
        {
            id: 'diag_slow', action: 'diagnose', requiresApproval: false, riskLevel: 'none',
            description: 'Top 10 slowest queries from pg_stat_statements',
            query: `SELECT LEFT(query,150) AS query, calls, ROUND(mean_exec_time::numeric,1) AS avg_ms, ROUND(total_exec_time::numeric/1000,1) AS total_sec FROM pg_stat_statements ORDER BY mean_exec_time DESC LIMIT 10`
        },
        {
            id: 'diag_active_slow', action: 'diagnose', requiresApproval: false, riskLevel: 'none',
            description: 'Currently running queries > 30 seconds',
            query: `SELECT pid, usename, now()-query_start AS duration, state, LEFT(query,200) AS query FROM pg_stat_activity WHERE state='active' AND query_start < now()-interval'30s' ORDER BY duration DESC`
        },
        {
            id: 'recommend_indexes', action: 'recommend', requiresApproval: false, riskLevel: 'none',
            description: 'Check for missing indexes on tables with high sequential scans'
        },
        {
            id: 'cancel_long', action: 'execute', requiresApproval: true, riskLevel: 'medium',
            description: 'Cancel queries running longer than 10 minutes',
            query: `SELECT pg_cancel_backend(pid) FROM pg_stat_activity WHERE state='active' AND query_start < now()-interval'10 min'`
        },
    ],
};
