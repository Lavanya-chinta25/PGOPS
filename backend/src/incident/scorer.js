/**
 * Incident severity scorer.
 *
 * P1: value >= 2x critical threshold
 * P2: value >= critical threshold
 * P3: value >= warn threshold
 * P4: value >= 80% of warn threshold
 */

const PLAYBOOK_MAP = {
    connections: 'highConnections',
    replication: 'replicationLag',
    locks: 'lockWaits',
    performance: 'slowQueries',
    storage: 'diskSpace',
    backup: 'autovacuum',
};

/**
 * Scores a signal breach by severity.
 *
 * @param {object} signal - Signal definition from signals.js
 * @param {number} value  - Current metric value
 * @returns {{ severity: 'P1'|'P2'|'P3'|'P4', estimatedImpact: string, recommendedPlaybook: string }}
 */
export const scoreIncident = (signal, value) => {
    const { warn, critical, direction } = signal.threshold;
    const exceeded = (v, thr) => direction === 'above' ? v >= thr : v <= thr;

    let severity;
    if (exceeded(value, critical * 2)) severity = 'P1';
    else if (exceeded(value, critical)) severity = 'P2';
    else if (exceeded(value, warn)) severity = 'P3';
    else if (exceeded(value, warn * 0.8)) severity = 'P4';
    else severity = 'P4';

    const impactMap = {
        P1: 'Critical — immediate user impact, all hands required',
        P2: 'High — degraded performance, escalate within 15 minutes',
        P3: 'Medium — approaching threshold, investigate within 1 hour',
        P4: 'Low — informational, review at next maintenance window',
    };

    return {
        severity,
        estimatedImpact: impactMap[severity],
        recommendedPlaybook: PLAYBOOK_MAP[signal.category] ?? 'slowQueries',
    };
};

export default { scoreIncident };
