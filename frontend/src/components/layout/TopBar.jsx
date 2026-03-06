import { useIncidents } from '../../hooks/useIncidents';
import EnvironmentSwitcher from './EnvironmentSwitcher';

export default function TopBar() {
    const { active } = useIncidents();
    const hasP1 = active.some((i) => i.severity === 'P1');

    return (
        <header className="topbar">
            <div className="topbar-brand">
                <span className="topbar-title">PgOps Agent</span>
                <span className="topbar-tagline">AI PostgreSQL Assistant</span>
            </div>

            <div className="topbar-right">
                <EnvironmentSwitcher />
                <div className={`health-dot ${hasP1 ? 'health-critical' : active.length > 0 ? 'health-warn' : 'health-ok'}`}>
                    <span className="health-dot-inner" />
                    <span className="health-label">
                        {hasP1 ? 'P1 Active' : active.length > 0 ? `${active.length} Alert${active.length > 1 ? 's' : ''}` : 'All Clear'}
                    </span>
                </div>
            </div>
        </header>
    );
}
