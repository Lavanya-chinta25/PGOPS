import QueryAnalyzer from '../components/performance/QueryAnalyzer';
import BeforeAfterChart from '../components/performance/BeforeAfterChart';
import { usePerformance } from '../hooks/usePerformance';
import { useEnvironment } from '../context/EnvironmentContext';
import { LoadingSpinner, MetricCard } from '../components/shared/index';

export default function PerformanceTuning() {
    const { activeEnv } = useEnvironment();
    const { audit, loading, error, runAudit } = usePerformance();

    return (
        <div className="page">
            <div className="page-hero">
                <h1>⚡ Performance Tuning</h1>
                <p>Automated index recommendations, vacuum analysis, connection pool health, bloat detection — all in one audit.</p>
            </div>

            <div className="audit-controls">
                <button
                    id="btn-run-audit"
                    className="btn-primary"
                    onClick={() => runAudit(activeEnv)}
                    disabled={loading}
                >
                    {loading ? <><LoadingSpinner size={16} /> Running Audit…</> : `▶ Run Full Audit (${activeEnv})`}
                </button>
            </div>

            {error && <div className="error-box">{error}</div>}

            {audit && (
                <div className="audit-report">
                    <div className="metrics-row">
                        <MetricCard label="Missing Indexes" value={audit.indexes?.missingIndexes?.length ?? '—'} color="#f59e0b" />
                        <MetricCard label="Tables Need Vacuum" value={audit.vacuum?.tablesNeedingVacuum?.length ?? '—'} color="#ef4444" />
                        <MetricCard label="Conn Utilization" value={`${audit.connections?.utilizationPct ?? '—'}%`} color="#7c6ef0" />
                        <MetricCard label="Disk Used" value={`${audit.resources?.system?.disk?.usedPercent ?? '—'}%`} color="#06b6d4" />
                    </div>

                    <div className="summary-box">
                        <h3>Summary</h3>
                        {audit.summary.map((s, i) => <div key={i} className="summary-item">{s}</div>)}
                    </div>
                </div>
            )}

            <div className="two-col">
                <QueryAnalyzer />
                <BeforeAfterChart />
            </div>
        </div>
    );
}
