import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function ROICalculator() {
    const [dbas, setDbas] = useState(2);
    const [databases, setDbs] = useState(5);
    const [hourlyRate, setRate] = useState(75);

    const annualDbaHours = dbas * databases * 40 * 52;  // 40 hrs/yr per db per DBA
    const annualSavingUSD = annualDbaHours * hourlyRate * 0.6; // 60% time saved
    const pgopsCost = 2400;
    const netSaving = annualSavingUSD - pgopsCost;
    const roi = (netSaving / pgopsCost * 100).toFixed(0);

    const chartData = [
        { name: 'Without PgOps', value: Math.round(annualSavingUSD) },
        { name: 'PgOps Cost', value: pgopsCost },
        { name: 'Net Saving', value: Math.max(0, Math.round(netSaving)) },
    ];

    return (
        <div className="roi-calculator">
            <h3 className="panel-title">ROI Calculator</h3>
            <p className="panel-sub">Estimate how much PgOps Agent saves vs manual DBA time.</p>

            <div className="roi-sliders">
                <label>
                    DBAs: <strong>{dbas}</strong>
                    <input type="range" min={1} max={20} value={dbas} onChange={(e) => setDbas(+e.target.value)} />
                </label>
                <label>
                    Databases: <strong>{databases}</strong>
                    <input type="range" min={1} max={100} value={databases} onChange={(e) => setDbs(+e.target.value)} />
                </label>
                <label>
                    Hourly Rate: <strong>${hourlyRate}</strong>
                    <input type="range" min={30} max={250} step={5} value={hourlyRate} onChange={(e) => setRate(+e.target.value)} />
                </label>
            </div>

            <div className="roi-summary">
                <div className="roi-stat"><span>Annual DBA Time Saved</span><strong>${annualSavingUSD.toLocaleString()}</strong></div>
                <div className="roi-stat"><span>PgOps Annual Cost</span><strong>${pgopsCost.toLocaleString()}</strong></div>
                <div className="roi-stat highlight"><span>Net Annual Saving</span><strong>${Math.max(0, Math.round(netSaving)).toLocaleString()}</strong></div>
                <div className="roi-stat"><span>ROI</span><strong>{roi}%</strong></div>
            </div>

            <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e2d4d" />
                    <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                    <Tooltip
                        contentStyle={{ background: '#0f1629', border: '1px solid #2d3a5a', borderRadius: 8 }}
                        formatter={(v) => `$${v.toLocaleString()}`}
                    />
                    <Bar dataKey="value" fill="#7c6ef0" radius={[4, 4, 0, 0]} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
