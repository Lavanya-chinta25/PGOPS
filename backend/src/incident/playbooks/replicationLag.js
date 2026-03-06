export default {
    id: 'replicationLag', name: 'Replication Lag', triggers: ['repl_lag_seconds', 'repl_slot_lag_mb'],
    rcaTemplate: 'Replication lag {{lag}}s — check standby server and network',
    steps: [
        {
            id: 'diag_replication', action: 'diagnose', requiresApproval: false, riskLevel: 'none', description: 'Check WAL sender status',
            query: `SELECT pid, application_name, client_addr, state, write_lag, flush_lag, replay_lag FROM pg_stat_replication`
        },
        {
            id: 'diag_slots', action: 'diagnose', requiresApproval: false, riskLevel: 'none', description: 'Check replication slot lag',
            query: `SELECT slot_name, active, pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(),restart_lsn)) AS slot_lag FROM pg_replication_slots`
        },
        { id: 'notify_ops', action: 'notify', requiresApproval: false, riskLevel: 'none', description: 'Alert operations team about replication lag' },
    ],
};
