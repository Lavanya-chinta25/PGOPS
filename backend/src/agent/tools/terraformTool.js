import { DynamicTool } from '@langchain/core/tools';
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import config from '../../config/index.js';
import logger from '../../api/middleware/logger.js';

const execAsync = promisify(exec);

// Only these terraform sub-commands are allowed (read-only)
const ALLOWED_COMMANDS = ['show', 'state list', 'state show', 'output', 'graph'];
const BLOCKED_COMMANDS = ['apply', 'destroy', 'init', 'import', 'push', 'refresh', 'taint', 'untaint', 'workspace'];

/**
 * Validates that the terraform sub-command is read-only.
 * @param {string} subCmd
 * @throws {Error} if command is blocked
 */
const validateCommand = (subCmd) => {
    const lower = subCmd.toLowerCase().trim();
    for (const blocked of BLOCKED_COMMANDS) {
        if (lower.startsWith(blocked)) {
            throw new Error(
                `Blocked: "terraform ${blocked}" is not permitted. Only read-only commands are allowed: ${ALLOWED_COMMANDS.join(', ')}.`
            );
        }
    }
};

/**
 * Terraform tool for inspecting infrastructure state (read-only).
 * Allowed commands: show, state list, state show, output, graph.
 *
 * Input: terraform sub-command string (e.g., "show", "state list", "output db_endpoint")
 */
export const terraformTool = new DynamicTool({
    name: 'terraform_state',
    description:
        'Inspect current Terraform state, list managed resources, and show resource configurations. Read-only operations only. Input should be a terraform sub-command like: "show", "state list", "state show aws_instance.db", or "output".',
    func: async (subCommand) => {
        try {
            const cmd = (subCommand || 'show').trim();

            validateCommand(cmd);

            const terraformDir = path.resolve(config.terraform.dir);
            const fullCmd = `terraform ${cmd}`;

            logger.info('Running terraform command', { command: fullCmd, dir: terraformDir });

            const { stdout, stderr } = await execAsync(fullCmd, {
                cwd: terraformDir,
                timeout: 60000,
                env: { ...process.env, TF_IN_AUTOMATION: 'true' },
            });

            if (stderr && stderr.trim() && !stderr.includes('Warning')) {
                logger.warn('terraform stderr', { stderr: stderr.substring(0, 500) });
            }

            if (!stdout || stdout.trim().length === 0) {
                return `terraform ${cmd} returned no output. The Terraform directory may be empty or not initialized.${stderr ? ` Note: ${stderr}` : ''}`;
            }

            // Limit output to prevent token overflow
            const truncated = stdout.length > 4000 ? stdout.substring(0, 4000) + '\n... (output truncated)' : stdout;
            return truncated;
        } catch (err) {
            if (err.code === 'ENOENT' || err.message.includes('not found')) {
                return 'terraform is not installed or not in PATH. Please ensure Terraform is installed.';
            }
            if (err.message.includes('No state file')) {
                return 'No Terraform state file found. Has "terraform init" and "terraform apply" been run?';
            }
            logger.error('terraform tool error', { error: err.message });
            return `Terraform Error: ${err.message}`;
        }
    },
});

export default terraformTool;
