/**
 * Staging environment profile.
 * Expects a local PostgreSQL 17 instance on port 5433.
 */
export default {
    name: 'staging',
    label: 'Staging',
    color: '#f59e0b',
    postgresql: {
        version: 17,
        port: 5433,
        maxConnections: 200,
        sharedBuffers: '256MB',
        effectiveCacheSize: '1GB',
        dbName: 'appdb_staging',
        dbUser: 'appuser_staging',
        connectionStringEnv: 'PG_CONNECTION_STRING_STAGING',
    },
    prometheus: {
        urlEnv: 'PROMETHEUS_URL_STAGING',
        defaultUrl: 'http://localhost:9091',
        port: 9091,
        retention: '15d',
        alerting: true,
    },
    pgbackrest: {
        stanzaEnv: 'PGBACKREST_STANZA_STAGING',
        defaultStanza: 'appdb-staging',
        retentionFull: 3,
        backupSchedule: 'daily',
    },
    monitoring: {
        enabled: true,
        alerting: true,
    },
};
