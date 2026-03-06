import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import ChatWindow from '../components/ChatWindow';
import InputBar from '../components/InputBar';
import IngestPanel from '../components/IngestPanel';
import AgentTaskGrid from '../components/agent/AgentTaskGrid';
import useChat from '../hooks/useChat';

export default function DBAgents() {
    const location = useLocation();
    const { messages, sendMessage, isLoading, error, sessionId } = useChat();
    const [inputValue, setInputValue] = useState('');

    // Handle pre-filled prompt from navigation state (e.g. from task grid on Home)
    useEffect(() => {
        if (location.state?.initialPrompt) {
            setInputValue(location.state.initialPrompt);
        }
    }, [location.state]);

    const handlePrompt = (prompt) => setInputValue(prompt);

    return (
        <div className="page db-agents-page">
            <div className="page-hero">
                <h1>🤖 DB Agents</h1>
                <p>AI-powered PostgreSQL analysis — index tuning, vacuum advisor, connection health, and more.</p>
            </div>

            <div className="agents-layout">
                <div className="agents-main">
                    <section className="section">
                        <h2 className="section-title">Quick Start</h2>
                        <AgentTaskGrid onPrompt={handlePrompt} />
                    </section>

                    <section className="section chat-section">
                        <h2 className="section-title">Chat with PgOps Agent</h2>
                        <ChatWindow messages={messages} isLoading={isLoading} />
                        <InputBar
                            onSend={sendMessage}
                            isLoading={isLoading}
                            value={inputValue}
                            onChange={setInputValue}
                        />
                    </section>
                </div>

                <aside className="agents-sidebar">
                    <IngestPanel />
                </aside>
            </div>
        </div>
    );
}
