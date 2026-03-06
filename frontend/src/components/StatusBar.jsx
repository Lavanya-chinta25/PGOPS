import React from 'react';
import { Loader2, CheckCircle, AlertCircle } from 'lucide-react';

/**
 * StatusBar — displays the agent's current operational status.
 *
 * @param {{ isLoading: boolean, error: string|null, lastTool: string|null }} props
 */
const StatusBar = ({ isLoading, error, lastTool }) => {
    if (!isLoading && !error) return null;

    const toolLabels = {
        knowledge_base: 'searching knowledge base',
        postgresql_query: 'querying PostgreSQL',
        prometheus_query: 'fetching Prometheus metrics',
        pgbackrest_status: 'checking pgBackRest',
        terraform_state: 'inspecting Terraform state',
        shell_command: 'running diagnostic command',
    };

    const statusText = isLoading
        ? lastTool
            ? `Agent is ${toolLabels[lastTool] || 'using ' + lastTool}...`
            : 'Agent is thinking...'
        : null;

    return (
        <div className={`status-bar ${error ? 'status-error' : 'status-loading'}`}>
            {isLoading && (
                <>
                    <Loader2 size={14} className="spin" />
                    <span>{statusText}</span>
                </>
            )}
            {error && !isLoading && (
                <>
                    <AlertCircle size={14} />
                    <span>Error: {error}</span>
                </>
            )}
        </div>
    );
};

export default StatusBar;
