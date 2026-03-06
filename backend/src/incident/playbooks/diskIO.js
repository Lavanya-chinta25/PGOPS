export default {
    id: 'diskIO', name: 'High Disk I/O', triggers: ['perf_block_read_time', 'perf_block_write_time'],
    rcaTemplate: 'High disk I/O — {{read_time}}ms read, {{write_time}}ms write',
    steps: [
        {
            id: 'diag_io_tables', action: 'diagnose', requiresApproval: false, riskLevel: 'none', description: 'Find tables with highest heap reads',
            query: `SELECT schemaname, relname, heap_blks_read, heap_blks_hit, idx_blks_read, idx_blks_hit FROM pg_statio_user_tables ORDER BY heap_blks_read DESC LIMIT 10`
        },
        { id: 'recommend_index', action: 'recommend', requiresApproval: false, riskLevel: 'none', description: 'Suggest indexes to reduce sequential reads' },
        { id: 'recommend_vacuum', action: 'recommend', requiresApproval: false, riskLevel: 'none', description: 'Suggest VACUUM to remove dead tuple overhead' },
    ],
};
