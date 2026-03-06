const FEATURES = [
    { icon: '🐘', title: 'PostgreSQL 17', desc: 'Full support for the latest PostgreSQL — logical replication, incremental backup, improved vacuum.' },
    { icon: '🔍', title: 'Query Insights', desc: 'EXPLAIN ANALYZE made easy. PgOps reads the plan tree and tells you exactly what to do.' },
    { icon: '🔒', title: 'Read-Only Safety', desc: 'Agent tools are strictly read-only. No INSERT, UPDATE, DELETE, or ALTER can be executed.' },
    { icon: '📚', title: 'RAG Runbooks', desc: 'Upload your own runbooks as PDFs or Markdown. The agent cites them in every answer.' },
    { icon: '📊', title: 'pg_stat views', desc: 'Deep integration with pg_stat_activity, pg_stat_statements, pg_stat_user_tables, and more.' },
    { icon: '🌐', title: 'Multi-Env', desc: 'Dev (5432), Staging (5433), Prod (5434) — one agent, three environments, one interface.' },
];

export default function PostgreSQLPage() {
    return (
        <div className="page">
            <div className="page-hero">
                <h1>🐘 PostgreSQL</h1>
                <p>Everything PgOps Agent knows about running PostgreSQL — locally, reliably, and efficiently.</p>
            </div>

            <div className="feature-grid">
                {FEATURES.map((f) => (
                    <div key={f.title} className="feature-card">
                        <div className="feature-icon">{f.icon}</div>
                        <h3>{f.title}</h3>
                        <p>{f.desc}</p>
                    </div>
                ))}
            </div>

            <div className="callout-box">
                <h3>💡 How It Works</h3>
                <ol>
                    <li>Ask a question in natural language</li>
                    <li>The agent routes to the right tool (knowledge_base, query_analyzer, vacuum_advisor, etc.)</li>
                    <li>Results are explained in plain English with actionable SQL</li>
                    <li>All operations are read-only — you always have the final say</li>
                </ol>
            </div>
        </div>
    );
}
