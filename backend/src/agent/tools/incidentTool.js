import { DynamicTool } from '@langchain/core/tools';
import { getActiveIncidents, getIncidentHistory, dismissIncident } from '../../incident/monitor.js';
import logger from '../../api/middleware/logger.js';

export const incidentTool = new DynamicTool({
    name: 'incident_manager',
    description:
        'List and manage active incidents and their playbooks. ' +
        'Input format: JSON or plain text. Supported actions: ' +
        '"list" — show active incidents, ' +
        '"history" — show last 20 resolved incidents, ' +
        '"get <id>" — details of specific incident, ' +
        '"dismiss <id>" — dismiss a false-positive incident.',
    func: async (input) => {
        try {
            const text = input?.trim().toLowerCase() ?? '';

            if (text === 'list' || text === '') {
                const active = getActiveIncidents();
                if (active.length === 0) return '✅ No active incidents at this time.';

                let out = `## Active Incidents (${active.length})\n\n`;
                active.forEach((inc) => {
                    out += `- **[${inc.severity}] ${inc.signal.name}** — ${inc.currentValue} ${inc.signal.unit} (threshold: ${inc.threshold})\n`;
                    out += `  Env: ${inc.environment} | Started: ${new Date(inc.firedAt).toLocaleString()}\n`;
                    out += `  ID: \`${inc.id}\`\n\n`;
                });
                return out;
            }

            if (text === 'history') {
                const history = getIncidentHistory();
                if (history.length === 0) return 'No resolved incidents in history.';
                let out = `## Incident History (last ${history.length})\n\n`;
                history.slice(0, 20).forEach((inc) => {
                    out += `- [${inc.severity}] **${inc.signal.name}** — resolved ${new Date(inc.resolvedAt ?? inc.firedAt).toLocaleString()}\n`;
                });
                return out;
            }

            if (text.startsWith('get ')) {
                const id = text.slice(4).trim();
                const all = [...getActiveIncidents(), ...getIncidentHistory()];
                const inc = all.find((i) => i.id === id);
                if (!inc) return `Incident ${id} not found.`;
                return `## Incident ${inc.id}\n\n` +
                    `- **Signal:** ${inc.signal.name}\n` +
                    `- **Severity:** ${inc.severity}\n` +
                    `- **Value:** ${inc.currentValue} ${inc.signal.unit}\n` +
                    `- **Threshold:** ${inc.threshold}\n` +
                    `- **Environment:** ${inc.environment}\n` +
                    `- **Fired:** ${new Date(inc.firedAt).toLocaleString()}\n` +
                    `- **Playbook:** ${inc.recommendedPlaybook ?? 'None'}\n`;
            }

            if (text.startsWith('dismiss ')) {
                const id = text.slice(8).trim();
                dismissIncident(id);
                return `Incident \`${id}\` dismissed.`;
            }

            return 'Unknown action. Use: list | history | get <id> | dismiss <id>';
        } catch (err) {
            logger.error('incidentTool error', { error: err.message });
            return `Incident manager error: ${err.message}`;
        }
    },
});
