import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { EnvironmentProvider } from './context/EnvironmentContext';
import AppRouter from './router/AppRouter';
import './index.css';

export default function App() {
    return (
        <EnvironmentProvider>
            <BrowserRouter>
                <AppRouter />
                <Toaster
                    position="top-right"
                    toastOptions={{
                        style: {
                            background: '#1a2240',
                            color: '#e2e8f0',
                            border: '1px solid #2d3a5a',
                            borderRadius: '10px',
                        },
                        duration: 4000,
                    }}
                />
            </BrowserRouter>
        </EnvironmentProvider>
    );
}
