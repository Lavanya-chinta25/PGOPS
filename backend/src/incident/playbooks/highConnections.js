export default {
    id: 'highConnections',
    name: 'High Connection Count',
    triggers: ['conn_utilization', 'conn_idle', 'conn_idle_in_txn'],
    rcaTemplate: 'Connection pool exhaustion — {{count}} of {{max}} connections used ({{pct}}%)',
    steps: [
        {
            id: 'diag_active', action: 'diagnose', requiresApproval: false, riskLevel: 'none',
            description: 'List all active connections grouped by state and client',
            query: `SELECT state, client_addr, COUNT(*), MAX(now()-state_change) AS longest FROM pg_stat_activity GROUP BY state, client_addr ORDER BY count DESC`
        },
        {
            id: 'diag_idle_txn', action: 'diagnose', requiresApproval: false, riskLevel: 'none',
            description: 'Find sessions idle in transaction > 5 minutes',
            query: `SELECT pid, usename, now()-state_change AS idle_time, LEFT(query,200) FROM pg_stat_activity WHERE state='idle in transaction' AND state_change < now()-interval'5 min' ORDER BY idle_time DESC`
        },
        {
            id: 'recommend_pool', action: 'recommend', requiresApproval: false, riskLevel: 'none',
            description: 'Recommend pgBouncer configuration based on current load'
        },
        {
            id: 'terminate_idle', action: 'execute', requiresApproval: true, riskLevel: 'high',
            description: 'Terminate idle-in-transaction sessions > 10 minutes',
            query: `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state='idle in transaction' AND state_change < now()-interval'10 min'`
        },
    ],
};
