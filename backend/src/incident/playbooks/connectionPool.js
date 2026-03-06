export default {
    id: 'connectionPool', name: 'Connection Pool Exhaustion', triggers: ['conn_utilization'],
    rcaTemplate: 'Connection pool at {{pct}}% — deploy pgBouncer',
    steps: [
        {
            id: 'diag_connections', action: 'diagnose', requiresApproval: false, riskLevel: 'none', description: 'Connection breakdown by application and state',
            query: `SELECT application_name, state, COUNT(*) FROM pg_stat_activity GROUP BY application_name, state ORDER BY count DESC LIMIT 20`
        },
        {
            id: 'recommend_pgbouncer', action: 'recommend', requiresApproval: false, riskLevel: 'none',
            description: 'Generate pgBouncer configuration for current workload'
        },
    ],
};
