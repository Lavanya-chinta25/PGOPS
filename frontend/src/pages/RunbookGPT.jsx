import ChatWindow from '../components/ChatWindow';
import InputBar from '../components/InputBar';
import IngestPanel from '../components/IngestPanel';
import useChat from '../hooks/useChat';
import { useState } from 'react';

const CHIPS = [
    'What tables have the most dead tuples?',
    'How do I check if autovacuum is running?',
    'Show me the top 5 slow queries',
    'Check WAL archiving status',
];

export default function RunbookGPT() {
    const { messages, sendMessage, isLoading } = useChat();
    const [input, setInput] = useState('');

    return (
        <div className="page">
            <div className="page-hero">
                <h1>📚 Runbook GPT</h1>
                <p>Ask anything about your PostgreSQL infrastructure. Answers grounded in your own runbooks and documentation.</p>
            </div>

            <div className="agents-layout">
                <div className="agents-main">
                    <div className="starter-chips">
                        {CHIPS.map((chip) => (
                            <button key={chip} className="chip" onClick={() => setInput(chip)}>{chip}</button>
                        ))}
                    </div>
                    <ChatWindow messages={messages} isLoading={isLoading} />
                    <InputBar onSend={sendMessage} isLoading={isLoading} value={input} onChange={setInput} />
                </div>
                <aside className="agents-sidebar"><IngestPanel /></aside>
            </div>
        </div>
    );
}
