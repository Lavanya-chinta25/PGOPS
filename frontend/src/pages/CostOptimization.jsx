import ROICalculator from '../components/cost/ROICalculator';

const FEATURES = [
    { icon: '💾', title: 'Disk Optimization', desc: 'Find and remove table bloat, dead tuples, and unused indexes that waste local storage.' },
    { icon: '🧠', title: 'Memory Tuning', desc: 'Right-size shared_buffers, work_mem, and effective_cache_size for your hardware.' },
    { icon: '🔌', title: 'Connection Pooling', desc: 'Analyze connection patterns and generate pgBouncer configs — no idle connections wasted.' },
    { icon: '📊', title: 'Query Cost Analysis', desc: 'Identify the most expensive queries by total execution time and optimize them.' },
];

export default function CostOptimization() {
    return (
        <div className="page">
            <div className="page-hero">
                <h1>💸 Resource Optimization</h1>
                <p>Squeeze maximum performance out of your local PostgreSQL — no cloud bills, just efficiency.</p>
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

            <ROICalculator />
        </div>
    );
}
