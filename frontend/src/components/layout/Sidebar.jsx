import { NavLink } from 'react-router-dom';
import { Database, BookOpen, Bot, AlertTriangle, LayoutDashboard, Zap, DollarSign } from 'lucide-react';
import { useIncidents } from '../../hooks/useIncidents';

const NavItem = ({ to, icon: Icon, label, badge }) => (
    <NavLink to={to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
        <Icon size={16} />
        <span>{label}</span>
        {badge > 0 && <span className="nav-badge">{badge}</span>}
    </NavLink>
);

export default function Sidebar() {
    const { active } = useIncidents();

    return (
        <nav className="sidebar">
            <div className="sidebar-logo">
                <span className="logo-elephant">🐘</span>
                <div>
                    <div className="logo-title">PgOps Agent</div>
                    <div className="logo-sub">ByteHubble</div>
                </div>
            </div>

            <div className="nav-section">
                <div className="nav-section-label">Overview</div>
                <NavItem to="/" icon={LayoutDashboard} label="Dashboard" />
            </div>

            <div className="nav-section">
                <div className="nav-section-label">Platform</div>
                <NavItem to="/platform/runbook-gpt" icon={BookOpen} label="Runbook GPT" />
                <NavItem to="/platform/db-agents" icon={Bot} label="DB Agents" />
                <NavItem to="/platform/incident-ai" icon={AlertTriangle} label="Incident AI" badge={active.length} />
            </div>

            <div className="nav-section">
                <div className="nav-section-label">Solutions</div>
                <NavItem to="/solutions/postgresql" icon={Database} label="PostgreSQL" />
                <NavItem to="/solutions/performance-tuning" icon={Zap} label="Performance" />
                <NavItem to="/solutions/cost-optimization" icon={DollarSign} label="Resources" />
            </div>
        </nav>
    );
}
