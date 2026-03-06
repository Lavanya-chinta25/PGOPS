export default {
    id: 'autovacuum',
    name: 'Autovacuum / Table Bloat',
    triggers: ['perf_table_bloat_pct', 'storage_dead_tuples_total'],
    rcaTemplate: 'Bloat detected — {{dead_tuples}} dead tuples across {{tables}} tables',
    steps: [
        {
            id: 'diag_bloat', action: 'diagnose', requiresApproval: false, riskLevel: 'none',
            description: 'Find top 10 tables by dead tuple count',
            query: `SELECT schemaname, relname, n_dead_tup, n_live_tup, ROUND(n_dead_tup*100.0/NULLIF(n_live_tup+n_dead_tup,0),2) AS dead_pct, last_autovacuum FROM pg_stat_user_tables WHERE n_dead_tup > 1000 ORDER BY n_dead_tup DESC LIMIT 10`
        },
        {
            id: 'diag_autovacuum_cfg', action: 'diagnose', requiresApproval: false, riskLevel: 'none',
            description: 'Check autovacuum configuration',
            query: `SELECT name, setting FROM pg_settings WHERE name LIKE 'autovacuum%'`
        },
        {
            id: 'vacuum_top', action: 'execute', requiresApproval: true, riskLevel: 'low',
            description: 'Run VACUUM ANALYZE on the top bloated table',
            query: `VACUUM (ANALYZE, VERBOSE) (SELECT schemaname||'.'||relname FROM pg_stat_user_tables ORDER BY n_dead_tup DESC LIMIT 1)`
        },
    ],
};
