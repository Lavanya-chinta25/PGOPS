import { createContext, useState, useContext } from 'react';

export const EnvironmentContext = createContext();

export function EnvironmentProvider({ children }) {
    const [activeEnv, setActiveEnv] = useState(
        localStorage.getItem('pgops_active_env') || 'dev'
    );

    const switchEnv = (env) => {
        localStorage.setItem('pgops_active_env', env);
        setActiveEnv(env);
    };

    return (
        <EnvironmentContext.Provider value={{ activeEnv, setActiveEnv: switchEnv }}>
            {children}
        </EnvironmentContext.Provider>
    );
}

export const useEnvironment = () => {
    const ctx = useContext(EnvironmentContext);
    if (!ctx) throw new Error('useEnvironment must be used within EnvironmentProvider');
    return ctx;
};
