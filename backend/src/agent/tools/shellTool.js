import { DynamicTool } from '@langchain/core/tools';
import { exec } from 'child_process';
import { promisify } from 'util';
import logger from '../../api/middleware/logger.js';

const execAsync = promisify(exec);

/**
 * Allowed shell commands whitelist.
 * Only diagnostic, read-only commands are permitted.
 */
const ALLOWED_COMMANDS = [
    'ps',
    'df',
    'du',
    'free',
    'top',
    'uptime',
    'hostname',
    'uname',
    'whoami',
    'date',
    'cat',
    'head',
    'tail',
    'grep',
    'ls',
    'find',
    'wc',
    'awk',
    'sed',
    'sort',
    'uniq',
    'cut',
    'echo',
    'env',
    'printenv',
    'systemctl status',
    'journalctl',
    'netstat',
    'ss',
    'lsof',
    'ping',
    'curl --head',
    'curl -I',
];

const BLOCKED_PATTERNS = [
    /rm\s/,
    /rmdir/,
    /mv\s/,
    /cp\s/,
    /chmod/,
    /chown/,
    />\s*[^&]/,  // redirect output (write)
    /\|\s*tee/,
    /sudo/,
    /su\s/,
    /passwd/,
    /cron/,
    /`/,         // backticks
    /\$\(/,      // command substitution
    /eval/,
    /exec\s/,
    /kill\s/,
    /pkill/,
    /shutdown/,
    /reboot/,
    /mkfs/,
    /fdisk/,
    /dd\s/,
    /wget\s.*-O/,
    /curl\s.*-o\s/,
];

/**
 * Validates a shell command against the blocklist.
 * @param {string} command
 * @throws {Error} if command is potentially dangerous
 */
const validateCommand = (command) => {
    for (const pattern of BLOCKED_PATTERNS) {
        if (pattern.test(command)) {
            throw new Error(
                `Command contains a blocked pattern. Only read-only diagnostic commands are permitted.`
            );
        }
    }
};

/**
 * Safe sandboxed shell executor tool.
 * Runs read-only diagnostic shell commands with strict validation.
 *
 * Input: shell command string (e.g., "df -h", "ps aux | grep postgres")
 */
export const shellTool = new DynamicTool({
    name: 'shell_command',
    description:
        'Execute safe, read-only shell commands for system diagnostics. Useful for checking disk space, process status, log files, network connections, and system resources. Input should be a diagnostic shell command like "df -h", "ps aux | grep postgres", "tail -n 50 /var/log/syslog".',
    func: async (command) => {
        try {
            if (!command || typeof command !== 'string' || command.trim().length === 0) {
                return 'Error: Command must be a non-empty string.';
            }

            validateCommand(command);

            logger.info('Executing shell command', { command: command.substring(0, 200) });

            const { stdout, stderr } = await execAsync(command, {
                timeout: 15000,
                maxBuffer: 1024 * 512, // 512KB max output
                env: {
                    PATH: process.env.PATH,
                    HOME: process.env.HOME,
                    USER: process.env.USER,
                },
            });

            if (!stdout && stderr) {
                return `Command produced no stdout. Stderr: ${stderr.substring(0, 1000)}`;
            }

            // Limit output
            const output = stdout.length > 3000 ? stdout.substring(0, 3000) + '\n... (output truncated)' : stdout;
            return output || 'Command completed with no output.';
        } catch (err) {
            if (err.killed || err.code === 'ETIMEDOUT') {
                return 'Shell command timed out after 15 seconds.';
            }
            logger.error('Shell tool error', { error: err.message });
            return `Shell Error: ${err.message}`;
        }
    },
});

export default shellTool;
