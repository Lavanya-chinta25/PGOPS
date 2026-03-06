export default {
    id: 'diskSpace', name: 'Disk Space', triggers: ['storage_db_size_mb', 'storage_largest_table_mb'],
    rcaTemplate: 'Database size {{size}}MB — approaching disk limit',
    steps: [
        {
            id: 'diag_sizes', action: 'diagnose', requiresApproval: false, riskLevel: 'none', description: 'Top 20 tables by total size',
            query: `SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS total_size FROM pg_tables WHERE schemaname NOT IN ('pg_catalog','information_schema') ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC LIMIT 20`
        },
        { id: 'recommend_archive', action: 'recommend', requiresApproval: false, riskLevel: 'none', description: 'Suggest table partitioning and archiving for large tables' },
    ],
};
