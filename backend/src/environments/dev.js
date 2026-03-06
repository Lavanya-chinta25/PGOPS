/**
 * Development environment profile.
 * Expects a local PostgreSQL 17 instance on port 5432.
 */
export default {
    name: 'dev',
    label: 'Development',
    color: '#22c55e',
    postgresql: {
        version: 17,
        port: 5432,
        maxConnections: 100,
        sharedBuffers: '128MB',
        effectiveCacheSize: '512MB',
        dbName: 'appdb_dev',
        dbUser: 'appuser_dev',
        connectionStringEnv: 'PG_CONNECTION_STRING_DEV',
    },
    prometheus: {
        urlEnv: 'PROMETHEUS_URL_DEV',
        defaultUrl: 'http://localhost:9090',
        port: 9090,
        retention: '7d',
        alerting: false,
    },
    pgbackrest: {
        stanzaEnv: 'PGBACKREST_STANZA_DEV',
        defaultStanza: 'appdb-dev',
        retentionFull: 1,
        backupSchedule: 'weekly',
    },
    monitoring: {
        enabled: true,
        alerting: false,
    },
};
