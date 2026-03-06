import { DynamicTool } from '@langchain/core/tools';
import { exec } from 'child_process';
import { promisify } from 'util';
import config from '../../config/index.js';
import logger from '../../api/middleware/logger.js';

const execAsync = promisify(exec);

// Only these pgbackrest sub-commands are allowed
const ALLOWED_COMMANDS = ['info', 'check', 'ls'];

/**
 * Parses pgbackrest info JSON output into a readable summary.
 * @param {string} stdout
 * @returns {string}
 */
const parseInfoOutput = (stdout) => {
    try {
        const data = JSON.parse(stdout);
        if (!Array.isArray(data) || data.length === 0) {
            return 'No stanza information returned from pgbackrest.';
        }

        return data
            .map((stanza) => {
                const backups = stanza.backup || [];
                const latestBackup = backups[backups.length - 1];
                const status = stanza.status;

                let summary = `Stanza: ${stanza.name}\nStatus: ${status.message} (code: ${status.code})`;

                if (latestBackup) {
                    summary += `\nLatest Backup:
  - Type: ${latestBackup.type}
  - Label: ${latestBackup.label}
  - Start: ${new Date(latestBackup.timestamp.start * 1000).toISOString()}
  - Stop: ${new Date(latestBackup.timestamp.stop * 1000).toISOString()}
  - Size: ${(latestBackup.info.size / 1024 / 1024).toFixed(2)} MB
  - Database size: ${(latestBackup.info.delta / 1024 / 1024).toFixed(2)} MB delta`;
                } else {
                    summary += '\nNo backups found.';
                }

                summary += `\nTotal backups: ${backups.length}`;
                return summary;
            })
            .join('\n\n---\n\n');
    } catch {
        // If not JSON, return raw output
        return stdout;
    }
};

/**
 * pgBackRest tool for checking backup status and WAL archiving health.
 * Only allows whitelisted read-only commands: info, check, ls.
 *
 * Input: sub-command name (e.g., "info", "check", "ls")
 */
export const pgbackrestTool = new DynamicTool({
    name: 'pgbackrest_status',
    description:
        'Check pgBackRest backup status, last backup time, WAL archiving status, and repository health. Input should be one of: "info", "check", or "ls". The "info" command returns backup inventory and status.',
    func: async (subCommand) => {
        try {
            const cmd = (subCommand || 'info').trim().toLowerCase().split(/\s+/)[0];

            if (!ALLOWED_COMMANDS.includes(cmd)) {
                return `Error: Command "${cmd}" is not allowed. Permitted commands: ${ALLOWED_COMMANDS.join(', ')}.`;
            }

            const stanza = config.pgbackrest.stanza;
            const fullCmd = `pgbackrest --stanza=${stanza} --output=json ${cmd}`;

            logger.info('Running pgbackrest command', { command: fullCmd });

            const { stdout, stderr } = await execAsync(fullCmd, { timeout: 30000 });

            if (stderr && stderr.trim()) {
                logger.warn('pgbackrest stderr', { stderr });
            }

            if (!stdout || stdout.trim().length === 0) {
                return `pgbackrest ${cmd} returned no output.${stderr ? ` Stderr: ${stderr}` : ''}`;
            }

            if (cmd === 'info') {
                return parseInfoOutput(stdout);
            }

            return stdout;
        } catch (err) {
            if (err.code === 'ENOENT' || err.message.includes('not found')) {
                return 'pgbackrest is not installed or not in PATH. Please ensure pgBackRest is installed on the system.';
            }
            logger.error('pgbackrest tool error', { error: err.message });
            return `pgBackRest Error: ${err.message}`;
        }
    },
});

export default pgbackrestTool;
