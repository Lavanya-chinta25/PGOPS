import axios from 'axios';
import logger from '../api/middleware/logger.js';

/**
 * Sends a Slack notification for P1/P2 incidents.
 * No-op if SLACK_WEBHOOK_URL is not configured.
 *
 * @param {object} incident - Full incident object
 */
export const notify = async (incident) => {
    const webhookUrl = process.env.SLACK_WEBHOOK_URL;
    if (!webhookUrl) return; // Silently skip

    if (!['P1', 'P2'].includes(incident.severity)) return;

    const color = incident.severity === 'P1' ? '#FF0000' : '#FF6600';
    const emoji = incident.severity === 'P1' ? '🚨' : '⚠️';

    const payload = {
        attachments: [
            {
                color,
                title: `${emoji} [${incident.severity}] PgOps Incident — ${incident.signal.name}`,
                fields: [
                    { title: 'Environment', value: incident.environment, short: true },
                    { title: 'Current Value', value: `${incident.currentValue} ${incident.signal.unit}`, short: true },
                    { title: 'Threshold', value: `${incident.threshold} ${incident.signal.unit}`, short: true },
                    { title: 'Severity', value: incident.severity, short: true },
                    { title: 'Impact', value: incident.estimatedImpact, short: false },
                    { title: 'Playbook', value: incident.recommendedPlaybook, short: true },
                ],
                footer: 'PgOps Agent — ByteHubble',
                ts: Math.floor(Date.now() / 1000),
            },
        ],
    };

    try {
        await axios.post(webhookUrl, payload, { timeout: 5000 });
        logger.info('Slack notification sent', { incidentId: incident.id, severity: incident.severity });
    } catch (err) {
        logger.warn('Slack notification failed', { error: err.message });
    }
};

export default { notify };
