import { useState, useCallback } from 'react';
import api from '../services/api';

/**
 * State for performance audit and single query explain.
 * Returns { audit, loading, error, runAudit, explainResult, explainLoading, explainQuery }
 */
export const usePerformance = () => {
    const [audit, setAudit] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [explainResult, setExplainResult] = useState(null);
    const [explainLoading, setExplainLoading] = useState(false);

    const runAudit = useCallback(async (environment = 'dev') => {
        setLoading(true);
        setError(null);
        try {
            const res = await api.post('/performance/audit', { environment });
            setAudit(res.data.report);
        } catch (err) {
            setError(err.response?.data?.error ?? err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    const explainQuery = useCallback(async (sql, environment = 'dev') => {
        setExplainLoading(true);
        setError(null);
        try {
            const res = await api.post('/performance/explain', { sql, environment });
            setExplainResult(res.data.result);
        } catch (err) {
            setError(err.response?.data?.error ?? err.message);
        } finally {
            setExplainLoading(false);
        }
    }, []);

    return { audit, loading, error, runAudit, explainResult, explainLoading, explainQuery };
};

export default usePerformance;
