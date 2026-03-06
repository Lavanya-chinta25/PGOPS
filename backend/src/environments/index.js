import dev from './dev.js';
import staging from './staging.js';
import prod from './prod.js';

const profiles = { dev, staging, prod };

/**
 * Returns the environment profile for the given name.
 * @param {string} name - 'dev' | 'staging' | 'prod'
 * @returns {object} Environment profile
 */
export const getProfile = (name) => {
    const profile = profiles[name];
    if (!profile) throw new Error(`Unknown environment: "${name}". Valid options: dev, staging, prod`);
    return profile;
};

/**
 * Returns all environment profiles as an array.
 * @returns {object[]}
 */
export const getAllProfiles = () => Object.values(profiles);

/**
 * Returns the currently active environment profile (from ACTIVE_ENVIRONMENT env var).
 * @returns {object}
 */
export const getActiveProfile = () => {
    const name = process.env.ACTIVE_ENVIRONMENT || 'dev';
    return getProfile(name);
};

/**
 * Returns the PostgreSQL connection string for the given environment.
 * @param {string} env - 'dev' | 'staging' | 'prod'
 * @returns {string}
 */
export const getConnectionString = (env) => {
    const profile = getProfile(env);
    const connStr = process.env[profile.postgresql.connectionStringEnv];
    if (!connStr) {
        throw new Error(
            `PostgreSQL connection string not set for ${env}. ` +
            `Set ${profile.postgresql.connectionStringEnv} in your .env file.`
        );
    }
    return connStr;
};

/**
 * Returns the Prometheus URL for the given environment.
 * @param {string} env - 'dev' | 'staging' | 'prod'
 * @returns {string}
 */
export const getPrometheusUrl = (env) => {
    const profile = getProfile(env);
    return process.env[profile.prometheus.urlEnv] || profile.prometheus.defaultUrl;
};

/**
 * Returns the pgBackRest stanza name for the given environment.
 * @param {string} env - 'dev' | 'staging' | 'prod'
 * @returns {string}
 */
export const getPgBackRestStanza = (env) => {
    const profile = getProfile(env);
    return process.env[profile.pgbackrest.stanzaEnv] || profile.pgbackrest.defaultStanza;
};

export default { getProfile, getAllProfiles, getActiveProfile, getConnectionString, getPrometheusUrl, getPgBackRestStanza };
