import { useNavigate } from 'react-router-dom';

const TASKS = [
    { icon: '🔍', title: 'Index Tuning', prompt: 'Find missing indexes on my dev database', env: 'dev' },
    { icon: '🧹', title: 'Vacuum Advisor', prompt: 'Optimize autovacuum for staging database', env: 'staging' },
    { icon: '🔌', title: 'Connection Health', prompt: 'Check connection pool health for dev', env: 'dev' },
    { icon: '📦', title: 'Bloat Detection', prompt: 'Find bloated tables and estimate wasted space', env: 'dev' },
    { icon: '📊', title: 'Slow Query Analysis', prompt: 'Analyze the top 10 slowest queries in dev', env: 'dev' },
    { icon: '🚨', title: 'Active Incidents', prompt: 'List all active incidents', env: 'dev' },
];

export default function AgentTaskGrid({ onPrompt }) {
    return (
        <div className="agent-task-grid">
            {TASKS.map((task) => (
                <button
                    key={task.title}
                    id={`task-${task.title.toLowerCase().replace(/\s/g, '-')}`}
                    className="task-card"
                    onClick={() => onPrompt?.(task.prompt)}
                >
                    <div className="task-icon">{task.icon}</div>
                    <div className="task-title">{task.title}</div>
                    <div className="task-cta">Ask Agent →</div>
                </button>
            ))}
        </div>
    );
}
