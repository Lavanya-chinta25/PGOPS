import cron from 'node-cron';
import pg from 'pg';
import { v4 as uuidv4 } from 'uuid';
import { EventEmitter } from 'events';
import SIGNALS from './signals.js';
import { scoreIncident } from './scorer.js';
import { notify } from './notifier.js';
import { getAllProfiles, getConnectionString } from '../environments/index.js';
import logger from '../api/middleware/logger.js';

const { Pool } = pg;
const MAX_HISTORY = 100;

/** In-memory stores */
const activeIncidents = new Map();  // id → incident
const incidentHistory = [];         // resolved incidents (FIFO, max MAX_HISTORY)
const pools = {};

/** Event emitter for SSE clients */
export const incidentEvents = new EventEmitter();
incidentEvents.setMaxListeners(50);

const getPool = (env) => {
    if (!pools[env]) {
        try {
            pools[env] = new Pool({ connectionString: getConnectionString(env), max: 2 });
        } catch {
            return null;
        }
    }
    return pools[env];
};

/**
 * Runs a single signal query and returns the numeric value.
 * Returns null on failure (PG not running etc).
 */
const runSignalQuery = async (signal, pool) => {
    if (!pool) return null;
    let client;
    try {
        client = await Promise.race([
            pool.connect(),
            new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 3000)),
        ]);
        const res = await client.query(signal.query);
        const raw = res.rows[0]?.value;
        return raw === null || raw === undefined ? null : parseFloat(raw);
    } catch {
        return null;
    } finally {
        if (client) client.release();
    }
};

/**
 * Checks if a value breaches a signal's threshold.
 */
const isBreached = (signal, value) => {
    if (value === null) return false;
    const { warn, direction } = signal.threshold;
    return direction === 'above' ? value >= warn : value <= warn;
};

/**
 * Core polling function — checks all signals across all environments.
 */
const poll = async () => {
    const profiles = getAllProfiles();

    for (const profile of profiles) {
        const pool = getPool(profile.name);
        if (!pool) continue;

        for (const signal of SIGNALS) {
            if (signal.source !== 'pg') continue;

            const value = await runSignalQuery(signal, pool);
            if (value === null) continue;

            const breached = isBreached(signal, value);
            const existingKey = `${profile.name}:${signal.id}`;
            const existing = activeIncidents.get(existingKey);

            if (breached && !existing) {
                const scored = scoreIncident(signal, value);
                const incident = {
                    id: uuidv4(),
                    key: existingKey,
                    signal,
                    environment: profile.name,
                    currentValue: value,
                    threshold: signal.threshold.warn,
                    firedAt: new Date().toISOString(),
                    ...scored,
                };

                activeIncidents.set(existingKey, incident);
                incidentEvents.emit('incident:new', incident);

                logger.warn('Incident fired', { id: incident.id, signal: signal.id, env: profile.name, value, severity: incident.severity });

                // Notify Slack for P1/P2
                notify(incident).catch(() => { });
            }

            if (!breached && existing) {
                // Resolve
                const resolved = { ...existing, resolvedAt: new Date().toISOString(), resolvedValue: value };
                activeIncidents.delete(existingKey);

                incidentHistory.unshift(resolved);
                if (incidentHistory.length > MAX_HISTORY) incidentHistory.pop();

                incidentEvents.emit('incident:resolved', resolved);
                logger.info('Incident resolved', { id: resolved.id, signal: signal.id, env: profile.name });
            }
        }
    }
};

let cronJob = null;

/** Starts the monitoring cron job. */
export const startMonitor = () => {
    const intervalMs = parseInt(process.env.INCIDENT_POLL_INTERVAL_MS || '30000');
    const cronExpr = intervalMs <= 10000 ? '*/10 * * * * *' : '*/30 * * * * *';

    cronJob = cron.schedule(cronExpr, poll, { scheduled: true });
    logger.info('Incident monitor started', { intervalMs, signals: SIGNALS.length });
};

/** Stops the monitoring cron job. */
export const stopMonitor = () => {
    if (cronJob) { cronJob.stop(); cronJob = null; }
};

export const getActiveIncidents = () => [...activeIncidents.values()];
export const getIncidentHistory = () => [...incidentHistory];

export const dismissIncident = (id) => {
    for (const [key, inc] of activeIncidents) {
        if (inc.id === id) {
            const dismissed = { ...inc, resolvedAt: new Date().toISOString(), dismissedBy: 'user' };
            activeIncidents.delete(key);
            incidentHistory.unshift(dismissed);
            if (incidentHistory.length > MAX_HISTORY) incidentHistory.pop();
            incidentEvents.emit('incident:resolved', dismissed);
            return true;
        }
    }
    return false;
};

export const approvePlaybookAction = (incidentId, actionId) => {
    for (const inc of activeIncidents.values()) {
        if (inc.id === incidentId) {
            inc.approvedActions = inc.approvedActions ?? [];
            inc.approvedActions.push({ actionId, approvedAt: new Date().toISOString() });
            incidentEvents.emit('incident:action_approved', { incidentId, actionId });
            return true;
        }
    }
    return false;
};

export default { startMonitor, stopMonitor, getActiveIncidents, getIncidentHistory, dismissIncident, approvePlaybookAction, incidentEvents };
