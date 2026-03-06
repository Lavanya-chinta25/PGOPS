// Shared UI components

export const StatusDot = ({ status = 'ok', size = 8 }) => {
    const colors = { ok: '#22c55e', warn: '#f59e0b', error: '#ef4444', idle: '#64748b', unknown: '#475569' };
    return (
        <span className="status-dot-wrap" style={{ '--dot-color': colors[status] ?? colors.unknown, '--dot-size': `${size}px` }}>
            <span className="status-dot" />
        </span>
    );
};

export const SeverityBadge = ({ severity }) => {
    const map = { P1: ['#ef4444', 'P1 Critical'], P2: ['#f97316', 'P2 High'], P3: ['#eab308', 'P3 Medium'], P4: ['#3b82f6', 'P4 Low'] };
    const [color, label] = map[severity] ?? ['#64748b', severity];
    return <span className="severity-badge" style={{ '--badge-color': color }}>{label}</span>;
};

export const EnvironmentBadge = ({ env }) => {
    const map = { dev: '#22c55e', staging: '#f59e0b', prod: '#ef4444' };
    return <span className="env-badge" style={{ '--badge-color': map[env] ?? '#64748b' }}>{env}</span>;
};

export const LoadingSpinner = ({ size = 20, color = '#7c6ef0' }) => (
    <span className="spinner" style={{ '--size': `${size}px`, '--color': color }} aria-label="Loading" />
);

export const EmptyState = ({ icon = '📭', title = 'Nothing here', description = '' }) => (
    <div className="empty-state">
        <div className="empty-icon">{icon}</div>
        <div className="empty-title">{title}</div>
        {description && <div className="empty-desc">{description}</div>}
    </div>
);

export const MetricCard = ({ label, value, unit = '', trend, color = '#7c6ef0' }) => (
    <div className="metric-card">
        <div className="metric-label">{label}</div>
        <div className="metric-value" style={{ color }}>{value}<span className="metric-unit">{unit}</span></div>
        {trend !== undefined && (
            <div className={`metric-trend ${trend >= 0 ? 'up' : 'down'}`}>{trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}%</div>
        )}
    </div>
);
