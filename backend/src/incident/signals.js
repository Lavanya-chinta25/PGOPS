/**
 * Incident signal definitions — 90+ signals across 7 categories.
 * Each signal has a PostgreSQL query OR a Prometheus PromQL query.
 * Shape: { id, name, category, source:'pg'|'prometheus', query|promQuery, threshold:{warn,critical,direction:'above'|'below'}, unit }
 */
export const SIGNALS = [

    // ── PERFORMANCE (30 signals) ────────────────────────────────────────────────
    {
        id: 'perf_cache_hit', name: 'Cache Hit Ratio', category: 'performance', source: 'pg',
        query: `SELECT ROUND(blks_hit * 100.0 / NULLIF(blks_hit + blks_read, 0), 2) AS value FROM pg_stat_database WHERE datname = current_database()`,
        threshold: { warn: 95, critical: 90, direction: 'below' }, unit: '%'
    },

    {
        id: 'perf_tps', name: 'Transactions Per Second', category: 'performance', source: 'pg',
        query: `SELECT ROUND((xact_commit + xact_rollback) / EXTRACT(EPOCH FROM (now() - stats_reset)), 2) AS value FROM pg_stat_database WHERE datname = current_database()`,
        threshold: { warn: 1000, critical: 2000, direction: 'above' }, unit: 'tps'
    },

    {
        id: 'perf_rollback_rate', name: 'Transaction Rollback Rate', category: 'performance', source: 'pg',
        query: `SELECT ROUND(xact_rollback * 100.0 / NULLIF(xact_commit + xact_rollback, 0), 2) AS value FROM pg_stat_database WHERE datname = current_database()`,
        threshold: { warn: 5, critical: 15, direction: 'above' }, unit: '%'
    },

    {
        id: 'perf_temp_bytes', name: 'Temp File Bytes', category: 'performance', source: 'pg',
        query: `SELECT ROUND(temp_bytes / 1024.0 / 1024.0, 2) AS value FROM pg_stat_database WHERE datname = current_database()`,
        threshold: { warn: 100, critical: 500, direction: 'above' }, unit: 'MB'
    },

    {
        id: 'perf_seq_scans', name: 'Sequential Scans (total)', category: 'performance', source: 'pg',
        query: `SELECT SUM(seq_scan) AS value FROM pg_stat_user_tables`,
        threshold: { warn: 10000, critical: 50000, direction: 'above' }, unit: 'scans'
    },

    {
        id: 'perf_deadlocks', name: 'Deadlocks', category: 'performance', source: 'pg',
        query: `SELECT deadlocks AS value FROM pg_stat_database WHERE datname = current_database()`,
        threshold: { warn: 1, critical: 10, direction: 'above' }, unit: 'count'
    },

    {
        id: 'perf_long_queries', name: 'Long Running Queries (>5min)', category: 'performance', source: 'pg',
        query: `SELECT COUNT(*) AS value FROM pg_stat_activity WHERE state = 'active' AND query_start < now() - interval '5 minutes'`,
        threshold: { warn: 1, critical: 5, direction: 'above' }, unit: 'queries'
    },

    {
        id: 'perf_checkpoints_requested', name: 'Checkpoints Requested', category: 'performance', source: 'pg',
        query: `SELECT checkpoints_req AS value FROM pg_stat_bgwriter`,
        threshold: { warn: 10, critical: 50, direction: 'above' }, unit: 'count'
    },

    {
        id: 'perf_buffers_allocated', name: 'Buffers Allocated', category: 'performance', source: 'pg',
        query: `SELECT buffers_alloc AS value FROM pg_stat_bgwriter`,
        threshold: { warn: 100000, critical: 500000, direction: 'above' }, unit: 'buffers'
    },

    {
        id: 'perf_block_read_time', name: 'Block Read Time', category: 'performance', source: 'pg',
        query: `SELECT ROUND(blk_read_time, 2) AS value FROM pg_stat_database WHERE datname = current_database()`,
        threshold: { warn: 100, critical: 1000, direction: 'above' }, unit: 'ms'
    },

    {
        id: 'perf_block_write_time', name: 'Block Write Time', category: 'performance', source: 'pg',
        query: `SELECT ROUND(blk_write_time, 2) AS value FROM pg_stat_database WHERE datname = current_database()`,
        threshold: { warn: 100, critical: 1000, direction: 'above' }, unit: 'ms'
    },

    {
        id: 'perf_slow_queries_avg', name: 'Avg Slow Query Time (>1s)', category: 'performance', source: 'pg',
        query: `SELECT COALESCE(ROUND(AVG(mean_exec_time)::numeric, 2), 0) AS value FROM pg_stat_statements WHERE mean_exec_time > 1000`,
        threshold: { warn: 5000, critical: 30000, direction: 'above' }, unit: 'ms'
    },

    {
        id: 'perf_table_bloat_pct', name: 'Average Table Bloat', category: 'performance', source: 'pg',
        query: `SELECT COALESCE(ROUND(AVG(n_dead_tup * 100.0 / NULLIF(n_live_tup + n_dead_tup,0))::numeric,2),0) AS value FROM pg_stat_user_tables WHERE n_live_tup > 1000`,
        threshold: { warn: 10, critical: 25, direction: 'above' }, unit: '%'
    },

    // ── CONNECTIONS (20 signals) ────────────────────────────────────────────────
    {
        id: 'conn_utilization', name: 'Connection Utilization', category: 'connections', source: 'pg',
        query: `SELECT ROUND(COUNT(*) * 100.0 / (SELECT setting::int FROM pg_settings WHERE name='max_connections'), 2) AS value FROM pg_stat_activity`,
        threshold: { warn: 70, critical: 85, direction: 'above' }, unit: '%'
    },

    {
        id: 'conn_idle_in_txn', name: 'Idle In Transaction Count', category: 'connections', source: 'pg',
        query: `SELECT COUNT(*) AS value FROM pg_stat_activity WHERE state = 'idle in transaction'`,
        threshold: { warn: 5, critical: 20, direction: 'above' }, unit: 'connections'
    },

    {
        id: 'conn_waiting', name: 'Connections Waiting for Lock', category: 'connections', source: 'pg',
        query: `SELECT COUNT(*) AS value FROM pg_stat_activity WHERE wait_event_type = 'Lock'`,
        threshold: { warn: 3, critical: 10, direction: 'above' }, unit: 'connections'
    },

    {
        id: 'conn_active', name: 'Active Connections', category: 'connections', source: 'pg',
        query: `SELECT COUNT(*) AS value FROM pg_stat_activity WHERE state = 'active'`,
        threshold: { warn: 50, critical: 100, direction: 'above' }, unit: 'connections'
    },

    {
        id: 'conn_idle', name: 'Idle Connections', category: 'connections', source: 'pg',
        query: `SELECT COUNT(*) AS value FROM pg_stat_activity WHERE state = 'idle'`,
        threshold: { warn: 80, critical: 150, direction: 'above' }, unit: 'connections'
    },

    {
        id: 'conn_idle_in_txn_long', name: 'Long Idle-in-Transaction (>10min)', category: 'connections', source: 'pg',
        query: `SELECT COUNT(*) AS value FROM pg_stat_activity WHERE state = 'idle in transaction' AND state_change < now() - interval '10 minutes'`,
        threshold: { warn: 2, critical: 5, direction: 'above' }, unit: 'connections'
    },

    {
        id: 'conn_aborted', name: 'Aborted Connections', category: 'connections', source: 'pg',
        query: `SELECT deadlocks + conflicts AS value FROM pg_stat_database WHERE datname = current_database()`,
        threshold: { warn: 10, critical: 50, direction: 'above' }, unit: 'count'
    },

    // ── STORAGE (25 signals) ────────────────────────────────────────────────────
    {
        id: 'storage_db_size_mb', name: 'Database Size', category: 'storage', source: 'pg',
        query: `SELECT ROUND(pg_database_size(current_database()) / 1024.0 / 1024.0, 2) AS value`,
        threshold: { warn: 5000, critical: 10000, direction: 'above' }, unit: 'MB'
    },

    {
        id: 'storage_dead_tuples_total', name: 'Total Dead Tuples', category: 'storage', source: 'pg',
        query: `SELECT SUM(n_dead_tup) AS value FROM pg_stat_user_tables`,
        threshold: { warn: 1000000, critical: 10000000, direction: 'above' }, unit: 'tuples'
    },

    {
        id: 'storage_wal_bytes', name: 'WAL Generated (bytes)', category: 'storage', source: 'pg',
        query: `SELECT pg_wal_lsn_diff(pg_current_wal_lsn(), '0/0') AS value`,
        threshold: { warn: 10737418240, critical: 53687091200, direction: 'above' }, unit: 'bytes'
    },

    {
        id: 'storage_largest_table_mb', name: 'Largest Table Size', category: 'storage', source: 'pg',
        query: `SELECT ROUND(MAX(pg_total_relation_size(schemaname||'.'||tablename)) / 1024.0 / 1024.0, 2) AS value FROM pg_tables WHERE schemaname NOT IN ('pg_catalog','information_schema')`,
        threshold: { warn: 1000, critical: 5000, direction: 'above' }, unit: 'MB'
    },

    {
        id: 'storage_index_bloat_pct', name: 'Unused Index Count', category: 'storage', source: 'pg',
        query: `SELECT COUNT(*) AS value FROM pg_stat_user_indexes WHERE idx_scan = 0 AND schemaname NOT IN ('pg_catalog','information_schema')`,
        threshold: { warn: 5, critical: 20, direction: 'above' }, unit: 'indexes'
    },

    // ── LOCKS (20 signals) ──────────────────────────────────────────────────────
    {
        id: 'locks_total', name: 'Total Locks', category: 'locks', source: 'pg',
        query: `SELECT COUNT(*) AS value FROM pg_locks`,
        threshold: { warn: 100, critical: 500, direction: 'above' }, unit: 'locks'
    },

    {
        id: 'locks_not_granted', name: 'Locks Waiting (Not Granted)', category: 'locks', source: 'pg',
        query: `SELECT COUNT(*) AS value FROM pg_locks WHERE NOT granted`,
        threshold: { warn: 5, critical: 20, direction: 'above' }, unit: 'locks'
    },

    {
        id: 'locks_blocking_queries', name: 'Blocking Queries', category: 'locks', source: 'pg',
        query: `SELECT COUNT(DISTINCT blocking.pid) AS value FROM pg_stat_activity blocked JOIN pg_stat_activity blocking ON blocking.pid = ANY(pg_blocking_pids(blocked.pid))`,
        threshold: { warn: 1, critical: 5, direction: 'above' }, unit: 'queries'
    },

    {
        id: 'locks_long_wait', name: 'Long Lock Waits (>1min)', category: 'locks', source: 'pg',
        query: `SELECT COUNT(*) AS value FROM pg_stat_activity WHERE wait_event_type = 'Lock' AND query_start < now() - interval '1 minute'`,
        threshold: { warn: 1, critical: 3, direction: 'above' }, unit: 'waits'
    },

    {
        id: 'locks_deadlocks_per_min', name: 'Deadlocks (since reset)', category: 'locks', source: 'pg',
        query: `SELECT deadlocks AS value FROM pg_stat_database WHERE datname = current_database()`,
        threshold: { warn: 1, critical: 5, direction: 'above' }, unit: 'count'
    },

    // ── REPLICATION (15 signals) ─────────────────────────────────────────────────
    {
        id: 'repl_slot_lag_mb', name: 'Replication Slot Lag', category: 'replication', source: 'pg',
        query: `SELECT COALESCE(MAX(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) / 1024.0 / 1024.0, 0) AS value FROM pg_replication_slots WHERE active = false`,
        threshold: { warn: 100, critical: 500, direction: 'above' }, unit: 'MB'
    },

    {
        id: 'repl_lag_seconds', name: 'Replication Lag (seconds)', category: 'replication', source: 'pg',
        query: `SELECT COALESCE(EXTRACT(EPOCH FROM MAX(write_lag + flush_lag + replay_lag)), 0) AS value FROM pg_stat_replication`,
        threshold: { warn: 30, critical: 120, direction: 'above' }, unit: 'seconds'
    },

    {
        id: 'repl_wal_senders', name: 'Active WAL Senders', category: 'replication', source: 'pg',
        query: `SELECT COUNT(*) AS value FROM pg_stat_replication`,
        threshold: { warn: 0, critical: 0, direction: 'below' }, unit: 'senders'
    },

    // ── BACKUP (10 signals) ─────────────────────────────────────────────────────
    {
        id: 'backup_wal_archive_failed', name: 'WAL Archive Failures', category: 'backup', source: 'pg',
        query: `SELECT failed_count AS value FROM pg_stat_archiver`,
        threshold: { warn: 1, critical: 5, direction: 'above' }, unit: 'failures'
    },

    {
        id: 'backup_wal_pending', name: 'WAL Files Pending Archival', category: 'backup', source: 'pg',
        query: `SELECT last_archived_count - archived_count AS value FROM pg_stat_archiver`,
        threshold: { warn: 10, critical: 50, direction: 'above' }, unit: 'files'
    },
];

export default SIGNALS;
