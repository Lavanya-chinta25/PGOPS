import { useIncidents } from '../../hooks/useIncidents';
import { SeverityBadge, EmptyState } from '../shared/index';
import IncidentCard from './IncidentCard';

export default function IncidentFeed() {
    const { active, history, loading } = useIncidents();

    if (loading) return <div className="incident-feed loading">Connecting to incident stream…</div>;

    return (
        <div className="incident-feed">
            {active.length > 0 && (
                <section>
                    <h3 className="feed-section-title">🔴 Active ({active.length})</h3>
                    {active.map((inc) => <IncidentCard key={inc.id} incident={inc} />)}
                </section>
            )}

            <section>
                <h3 className="feed-section-title">📋 Recent History</h3>
                {history.length === 0
                    ? <EmptyState icon="✅" title="No incidents" description="All signals within threshold" />
                    : history.slice(0, 10).map((inc) => <IncidentCard key={inc.id} incident={inc} resolved />)
                }
            </section>
        </div>
    );
}
