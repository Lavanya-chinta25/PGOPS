/**
 * Production environment profile.
 * Expects a local PostgreSQL 17 instance on port 5434.
 */
export default {
    name: 'prod',
    label: 'Production',
    color: '#ef4444',
    postgresql: {
        version: 17,
        port: 5434,
        maxConnections: 500,
        sharedBuffers: '512MB',
        effectiveCacheSize: '2GB',
        dbName: 'appdb_prod',
        dbUser: 'appuser_prod',
        connectionStringEnv: 'PG_CONNECTION_STRING_PROD',
    },
    prometheus: {
        urlEnv: 'PROMETHEUS_URL_PROD',
        defaultUrl: 'http://localhost:9092',
        port: 9092,
        retention: '30d',
        alerting: true,
    },
    pgbackrest: {
        stanzaEnv: 'PGBACKREST_STANZA_PROD',
        defaultStanza: 'appdb-prod',
        retentionFull: 7,
        backupSchedule: 'twice-daily',
    },
    monitoring: {
        enabled: true,
        alerting: true,
        grafanaAlerts: true,
    },
};
