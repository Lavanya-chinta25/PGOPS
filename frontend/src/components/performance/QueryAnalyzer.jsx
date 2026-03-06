import { useState } from 'react';
import { usePerformance } from '../../hooks/usePerformance';
import { useEnvironment } from '../../context/EnvironmentContext';
import { LoadingSpinner } from '../shared/index';
import CopyButton from '../shared/CopyButton';

export default function QueryAnalyzer() {
    const [sql, setSql] = useState('');
    const { activeEnv } = useEnvironment();
    const { explainResult, explainLoading, error, explainQuery } = usePerformance();

    return (
        <div className="query-analyzer">
            <h3 className="panel-title">Query Analyzer</h3>
            <p className="panel-sub">Enter a SELECT query to run EXPLAIN ANALYZE and get optimization recommendations.</p>

            <div className="sql-editor-wrap">
                <textarea
                    id="query-analyzer-input"
                    className="sql-textarea"
                    rows={6}
                    value={sql}
                    onChange={(e) => setSql(e.target.value)}
                    placeholder="SELECT * FROM orders WHERE status = 'pending'..."
                    spellCheck={false}
                />
                <div className="sql-editor-footer">
                    <span className="env-tag">{activeEnv}</span>
                    <button
                        id="btn-explain-query"
                        className="btn-primary btn-sm"
                        onClick={() => explainQuery(sql, activeEnv)}
                        disabled={explainLoading || !sql.trim()}
                    >
                        {explainLoading ? <><LoadingSpinner size={14} /> Analyzing…</> : '⚡ Explain Query'}
                    </button>
                </div>
            </div>

            {error && <div className="error-box">{error}</div>}

            {explainResult && !explainResult.error && (
                <div className="explain-result">
                    <div className="explain-metrics">
                        <div className="explain-metric"><span>Total Cost</span><strong>{explainResult.totalCost?.toFixed(2)}</strong></div>
                        <div className="explain-metric"><span>Exec Time</span><strong>{explainResult.executionTimeMs?.toFixed(1)}ms</strong></div>
                        <div className="explain-metric"><span>Plan Time</span><strong>{explainResult.planningTimeMs?.toFixed(1)}ms</strong></div>
                    </div>

                    {explainResult.warnings?.length > 0 && (
                        <div className="warning-list">
                            <h4>⚠️ Warnings</h4>
                            {explainResult.warnings.map((w, i) => <div key={i} className="warning-item">• {w}</div>)}
                        </div>
                    )}

                    {explainResult.recommendations?.length > 0 && (
                        <div className="recommendation-list">
                            <h4>💡 Recommendations</h4>
                            {explainResult.recommendations.map((r, i) => <div key={i} className="rec-item">• {r}</div>)}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
