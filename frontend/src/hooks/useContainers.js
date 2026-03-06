import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';

/**
 * Polls GET /api/environments and GET /api/incidents every 10s.
 * Returns { environments, loading, error, refresh }
 */
export const useContainers = () => {
    const [environments, setEnvironments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const refresh = useCallback(async () => {
        try {
            const res = await api.get('/environments');
            setEnvironments(res.data.environments ?? []);
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        refresh();
        const interval = setInterval(refresh, 10000);
        return () => clearInterval(interval);
    }, [refresh]);

    return { environments, loading, error, refresh };
};

export default useContainers;
