import { useState, useEffect } from 'react';
import IncidentFeed from '../components/incidents/IncidentFeed';
import { useIncidents } from '../hooks/useIncidents';
import { MetricCard } from '../components/shared/index';
import { getPlaybooks } from '../services/incidentApi';

export default function IncidentAI() {
    const { active, history } = useIncidents();
    const [playbooks, setPlaybooks] = useState([]);

    useEffect(() => {
        getPlaybooks().then((d) => setPlaybooks(d.playbooks ?? [])).catch(() => { });
    }, []);

    return (
        <div className="page">
            <div className="page-hero">
                <h1>🚨 Incident AI</h1>
                <p>Real-time monitoring across 35 signals. Automatic triage, playbook selection, and approval workflows.</p>
            </div>

            <div className="metrics-row">
                <MetricCard label="Active Incidents" value={active.length} color={active.length > 0 ? '#ef4444' : '#22c55e'} />
                <MetricCard label="P1 Critical" value={active.filter(i => i.severity === 'P1').length} color="#ef4444" />
                <MetricCard label="Resolved Today" value={history.length} color="#22c55e" />
                <MetricCard label="Playbooks" value={playbooks.length || 8} color="#7c6ef0" />
            </div>

            <div className="two-col">
                <div>
                    <h2 className="section-title">Live Incident Feed</h2>
                    <IncidentFeed />
                </div>
                <div>
                    <h2 className="section-title">Available Playbooks</h2>
                    <div className="playbook-grid">
                        {playbooks.map((p) => (
                            <div key={p.id} className="playbook-card">
                                <div className="playbook-name">{p.name}</div>
                                <div className="playbook-steps">{p.steps?.length ?? 0} steps</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
