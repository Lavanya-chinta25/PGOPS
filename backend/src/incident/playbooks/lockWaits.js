export default {
    id: 'lockWaits',
    name: 'Lock Contention / Deadlocks',
    triggers: ['locks_not_granted', 'locks_blocking_queries', 'locks_deadlocks_per_min'],
    rcaTemplate: 'Lock contention — {{blocking}} blocking PIDs, {{waiting}} waiting queries',
    steps: [
        {
            id: 'diag_blocking', action: 'diagnose', requiresApproval: false, riskLevel: 'none',
            description: 'Find all blocking queries and blocked sessions',
            query: `SELECT blocked.pid AS blocked_pid, blocked.usename, blocking.pid AS blocking_pid, blocking.query, now()-blocked.query_start AS waiting_time FROM pg_stat_activity blocked JOIN pg_stat_activity blocking ON blocking.pid = ANY(pg_blocking_pids(blocked.pid)) ORDER BY waiting_time DESC`
        },
        {
            id: 'diag_locks', action: 'diagnose', requiresApproval: false, riskLevel: 'none',
            description: 'List all ungranted lock requests',
            query: `SELECT pid, mode, locktype, relation::regclass, granted FROM pg_locks WHERE NOT granted`
        },
        {
            id: 'cancel_slow', action: 'execute', requiresApproval: true, riskLevel: 'medium',
            description: 'Cancel the longest-running blocking query (soft cancel first)',
            query: `SELECT pg_cancel_backend(pid) FROM pg_stat_activity WHERE pid IN (SELECT UNNEST(pg_blocking_pids(pid)) FROM pg_stat_activity WHERE wait_event_type='Lock') AND query_start < now()-interval'5 min'`
        },
        {
            id: 'terminate_blocker', action: 'execute', requiresApproval: true, riskLevel: 'high',
            description: 'Force-terminate the top blocking PID if cancel did not work',
            query: `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE pid = (SELECT UNNEST(pg_blocking_pids(pid)) FROM pg_stat_activity WHERE wait_event_type='Lock' LIMIT 1)`
        },
    ],
};
