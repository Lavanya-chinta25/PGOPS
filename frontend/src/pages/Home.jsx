import { useState, useEffect } from 'react';
import { MetricCard, EmptyState, LoadingSpinner } from '../components/shared/index';
import { useIncidents } from '../hooks/useIncidents';
import AgentTaskGrid from '../components/agent/AgentTaskGrid';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function Home() {
    const { active } = useIncidents();
    const navigate = useNavigate();
    const [health, setHealth] = useState(null);

    useEffect(() => {
        api.get('/health').then((r) => setHealth(r.data)).catch(() => { });
    }, []);

    const handlePrompt = (prompt) => {
        navigate('/platform/db-agents', { state: { initialPrompt: prompt } });
    };

    return (
        <div className="page">
            <div className="page-hero">
                <h1>PostgreSQL Infrastructure Dashboard</h1>
                <p>Monitor, optimize, and manage your local PostgreSQL environments with AI.</p>
            </div>

            <div className="metrics-row">
                <MetricCard label="Active Incidents" value={active.length} color={active.length > 0 ? '#ef4444' : '#22c55e'} />
                <MetricCard label="Signals Monitored" value={34} unit=" signals" color="#7c6ef0" />
                <MetricCard label="Playbooks Ready" value={8} color="#06b6d4" />
                <MetricCard label="Backend Status" value={health ? 'Online' : '...'} color={health ? '#22c55e' : '#64748b'} />
            </div>

            <section className="section">
                <h2 className="section-title">Quick Actions</h2>
                <AgentTaskGrid onPrompt={handlePrompt} />
            </section>

            {active.length > 0 && (
                <section className="section">
                    <h2 className="section-title">🔴 Active Incidents</h2>
                    {active.slice(0, 3).map((inc) => (
                        <div key={inc.id} className="incident-row">
                            <span className={`sev-dot sev-${inc.severity?.toLowerCase()}`} />
                            <strong>{inc.signal?.name}</strong>
                            <span>{inc.currentValue} {inc.signal?.unit}</span>
                            <span className="muted">{inc.environment}</span>
                        </div>
                    ))}
                </section>
            )}
        </div>
    );
}
