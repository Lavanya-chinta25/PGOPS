/**
 * Intent detector — classifies a user message into a structured intent.
 *
 * Returns: { type, environment, action, raw }
 * Types: provision | manage_container | performance | incident | backup | metrics | cost | query
 */

const ENV_PATTERN = /\b(dev|development|staging|stage|prod|production)\b/i;

const KEYWORDS = {
    provision: /\b(setup|create|provision|spin up|initialise|initialize|bootstrap|new environment)\b/i,
    manage: /\b(start|stop|restart|destroy|kill|remove|teardown)\b/i,
    performance: /\b(slow|explain|analyze|analyse|index|vacuum|bloat|dead tuple|autovacuum|freeze)\b/i,
    incident: /\b(alert|down|failing|error|outage|incident|paging|p1|p2|critical|emergency)\b/i,
    backup: /\b(pgbackrest|backup|restore|wal|archive|recovery|pitr)\b/i,
    metrics: /\b(prometheus|grafana|metric|monitoring|dashboard|cpu|memory usage|disk usage)\b/i,
    cost: /\b(cost|resource|disk|memory|storage|resize|rightsiz|optimize resource)\b/i,
};

/**
 * Extracts the environment name mentioned in a message.
 * @param {string} msg
 * @returns {'dev'|'staging'|'prod'|null}
 */
const extractEnvironment = (msg) => {
    const match = msg.match(ENV_PATTERN);
    if (!match) return null;
    const raw = match[1].toLowerCase();
    if (raw === 'development') return 'dev';
    if (raw === 'stage') return 'staging';
    if (raw === 'production') return 'prod';
    return raw;
};

/**
 * Classifies a user message into a structured intent.
 *
 * @param {string} message - Raw user input
 * @returns {{ type: string, environment: string|null, raw: string }}
 */
export const detectIntent = (message) => {
    const msg = message.toLowerCase();
    const environment = extractEnvironment(msg);

    for (const [type, regex] of Object.entries(KEYWORDS)) {
        if (regex.test(message)) {
            return { type, environment, raw: message };
        }
    }

    return { type: 'query', environment, raw: message };
};

export default { detectIntent };
