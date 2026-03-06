import React from 'react';
import { BookOpen, Database, BarChart2, Archive, Server, Terminal } from 'lucide-react';

const TOOL_META = {
    knowledge_base: {
        label: 'Knowledge Base',
        icon: BookOpen,
        color: '#a78bfa',
        description: 'Searched runbooks, documentation, and stored infrastructure knowledge.',
    },
    postgresql_query: {
        label: 'PostgreSQL Query',
        icon: Database,
        color: '#34d399',
        description: 'Executed a read-only SQL query against the live PostgreSQL instance.',
    },
    prometheus_query: {
        label: 'Prometheus Metrics',
        icon: BarChart2,
        color: '#fb923c',
        description: 'Queried live Prometheus metrics for infrastructure health data.',
    },
    pgbackrest_status: {
        label: 'pgBackRest',
        icon: Archive,
        color: '#c084fc',
        description: 'Checked pgBackRest backup status and WAL archiving health.',
    },
    terraform_state: {
        label: 'Terraform State',
        icon: Server,
        color: '#60a5fa',
        description: 'Inspected Terraform-managed infrastructure state (read-only).',
    },
    shell_command: {
        label: 'Shell Command',
        icon: Terminal,
        color: '#94a3b8',
        description: 'Executed a safe, read-only diagnostic shell command.',
    },
};

/**
 * SourcePanel — displays which tools and data sources the agent consulted.
 *
 * @param {{ toolsUsed: string[] }} props
 */
const SourcePanel = ({ toolsUsed }) => {
    if (!toolsUsed || toolsUsed.length === 0) return null;

    return (
        <div className="source-panel">
            <p className="source-panel-title">📎 Sources Used</p>
            <div className="source-list">
                {toolsUsed.map((tool) => {
                    const meta = TOOL_META[tool] || {
                        label: tool,
                        icon: Terminal,
                        color: '#64748b',
                        description: `Tool: ${tool}`,
                    };
                    const Icon = meta.icon;

                    return (
                        <div key={tool} className="source-item" style={{ borderLeftColor: meta.color }}>
                            <Icon size={14} style={{ color: meta.color, flexShrink: 0, marginTop: 2 }} />
                            <div>
                                <p className="source-item-label" style={{ color: meta.color }}>
                                    {meta.label}
                                </p>
                                <p className="source-item-desc">{meta.description}</p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default SourcePanel;
