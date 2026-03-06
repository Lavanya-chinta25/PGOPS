import { useState, useEffect, useRef } from 'react';

/**
 * Connects to GET /api/stream/incidents SSE endpoint.
 * Returns { active, history, loading, error }
 */
export const useIncidents = () => {
    const [active, setActive] = useState([]);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const esRef = useRef(null);

    useEffect(() => {
        const es = new EventSource('/api/stream/incidents');
        esRef.current = es;

        es.addEventListener('snapshot', (e) => {
            const data = JSON.parse(e.data);
            setActive(data.active ?? []);
            setLoading(false);
        });

        es.addEventListener('incident:new', (e) => {
            const inc = JSON.parse(e.data);
            setActive((prev) => [...prev.filter((i) => i.id !== inc.id), inc]);
        });

        es.addEventListener('incident:resolved', (e) => {
            const inc = JSON.parse(e.data);
            setActive((prev) => prev.filter((i) => i.id !== inc.id));
            setHistory((prev) => [inc, ...prev].slice(0, 50));
        });

        es.onerror = () => {
            setError('Lost connection to incident stream. Reconnecting...');
            setLoading(false);
        };

        return () => es.close();
    }, []);

    return { active, history, loading, error };
};

export default useIncidents;
