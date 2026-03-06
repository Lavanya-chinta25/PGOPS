import toast from 'react-hot-toast';
import { useEnvironment } from '../../context/EnvironmentContext';

const ENVS = [
    { name: 'dev', label: 'Dev', color: '#22c55e', port: 5432 },
    { name: 'staging', label: 'Staging', color: '#f59e0b', port: 5433 },
    { name: 'prod', label: 'Prod', color: '#ef4444', port: 5434 },
];

export default function EnvironmentSwitcher() {
    const { activeEnv, setActiveEnv } = useEnvironment();

    const handleSwitch = (env) => {
        if (env === 'prod') {
            toast('⚠️ Switching to PRODUCTION — all queries will run against prod database', {
                icon: '🔴',
                duration: 5000,
                style: { background: '#450a0a', color: '#fca5a5', border: '1px solid #ef4444' },
            });
        }
        setActiveEnv(env);
    };

    return (
        <div className="env-switcher">
            {ENVS.map((env) => (
                <button
                    key={env.name}
                    id={`env-btn-${env.name}`}
                    onClick={() => handleSwitch(env.name)}
                    className={`env-pill ${activeEnv === env.name ? 'active' : ''}`}
                    style={{ '--env-color': env.color }}
                    title={`PostgreSQL port ${env.port}`}
                >
                    <span className="env-dot" />
                    {env.label}
                </button>
            ))}
        </div>
    );
}
