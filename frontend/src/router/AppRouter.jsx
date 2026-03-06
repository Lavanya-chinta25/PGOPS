import { Routes, Route } from 'react-router-dom';
import AppShell from '../components/layout/AppShell';
import Home from '../pages/Home';
import RunbookGPT from '../pages/RunbookGPT';
import DBAgents from '../pages/DBAgents';
import IncidentAI from '../pages/IncidentAI';
import PostgreSQL from '../pages/PostgreSQLPage';
import PerformanceTuning from '../pages/PerformanceTuning';
import CostOptimization from '../pages/CostOptimization';

export default function AppRouter() {
    return (
        <Routes>
            <Route element={<AppShell />}>
                <Route index element={<Home />} />
                <Route path="/platform/runbook-gpt" element={<RunbookGPT />} />
                <Route path="/platform/db-agents" element={<DBAgents />} />
                <Route path="/platform/incident-ai" element={<IncidentAI />} />
                <Route path="/solutions/postgresql" element={<PostgreSQL />} />
                <Route path="/solutions/performance-tuning" element={<PerformanceTuning />} />
                <Route path="/solutions/cost-optimization" element={<CostOptimization />} />
            </Route>
        </Routes>
    );
}
