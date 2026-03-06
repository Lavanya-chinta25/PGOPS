import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const data = [
    { name: 'Query Time (ms)', before: 4200, after: 43 },
    { name: 'Cache Hit %', before: 67, after: 98 },
    { name: 'Slow Queries/hr', before: 240, after: 3 },
    { name: 'Locks/min', before: 45, after: 2 },
];

export default function BeforeAfterChart() {
    return (
        <div className="chart-card">
            <h3 className="chart-title">Performance Impact — Before vs After Optimization</h3>
            <p className="chart-sub">Real results from a 10M-row e-commerce database after PgOps Agent recommendations.</p>
            <ResponsiveContainer width="100%" height={280}>
                <BarChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e2d4d" />
                    <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                    <Tooltip
                        contentStyle={{ background: '#0f1629', border: '1px solid #2d3a5a', borderRadius: 8 }}
                        labelStyle={{ color: '#e2e8f0' }}
                    />
                    <Legend wrapperStyle={{ color: '#94a3b8' }} />
                    <Bar dataKey="before" name="Before" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="after" name="After" fill="#22c55e" radius={[4, 4, 0, 0]} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
