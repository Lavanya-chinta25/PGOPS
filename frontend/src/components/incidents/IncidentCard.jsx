import { useState } from 'react';
import { SeverityBadge, EnvironmentBadge } from '../shared/index';
import { approveAction, dismissIncident } from '../../services/incidentApi';
import toast from 'react-hot-toast';

export default function IncidentCard({ incident, resolved = false }) {
    const [expanded, setExpanded] = useState(false);
    const [approving, setApproving] = useState(null);

    const handleApprove = async (step) => {
        setApproving(step.id);
        try {
            await approveAction(incident.id, step.id);
            toast.success(`Action "${step.description}" approved`);
        } catch {
            toast.error('Failed to approve action');
        } finally {
            setApproving(null);
        }
    };

    const handleDismiss = async () => {
        try {
            await dismissIncident(incident.id);
            toast.success('Incident dismissed');
        } catch {
            toast.error('Failed to dismiss');
        }
    };

    return (
        <div className={`incident-card ${resolved ? 'resolved' : ''}`}>
            <div className="incident-header" onClick={() => setExpanded((e) => !e)}>
                <SeverityBadge severity={incident.severity} />
                <span className="incident-name">{incident.signal?.name}</span>
                <span className="incident-value">{incident.currentValue} {incident.signal?.unit}</span>
                <EnvironmentBadge env={incident.environment} />
                <span className="incident-time">{new Date(incident.firedAt).toLocaleTimeString()}</span>
                <span className="expand-toggle">{expanded ? '▲' : '▼'}</span>
            </div>

            {expanded && (
                <div className="incident-body">
                    <p><strong>Impact:</strong> {incident.estimatedImpact}</p>
                    <p><strong>Playbook:</strong> {incident.recommendedPlaybook}</p>
                    <p><strong>Threshold:</strong> {incident.threshold} {incident.signal?.unit}</p>
                    {!resolved && (
                        <div className="incident-actions">
                            <button onClick={handleDismiss} className="btn-secondary btn-sm">Dismiss (False Positive)</button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
