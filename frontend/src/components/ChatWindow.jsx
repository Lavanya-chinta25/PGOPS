import React, { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';
import { Database, Wifi, WifiOff } from 'lucide-react';

const STARTER_PROMPTS = [
    'What is the current PostgreSQL backup status?',
    'Show me the top 5 slowest queries',
    'Is Prometheus scraping all targets?',
    'Explain the Terraform infrastructure',
    'What does the latest pgBackRest log show?',
];

/**
 * ChatWindow — main chat interface with message list and starter prompts.
 *
 * @param {{ messages: Array, isLoading: boolean, onSendMessage: function, isConnected: boolean }} props
 */
const ChatWindow = ({ messages, isLoading, onSendMessage, isConnected }) => {
    const bottomRef = useRef(null);

    // Auto-scroll to latest message
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isLoading]);

    const isEmpty = messages.length === 0;

    return (
        <div className="chat-window">
            {/* Header */}
            <div className="chat-header">
                <div className="chat-header-left">
                    <div className="logo-icon">🐘</div>
                    <div>
                        <h1 className="chat-title">PgOps Agent</h1>
                        <p className="chat-subtitle">AI PostgreSQL Infrastructure Assistant</p>
                    </div>
                </div>
                <div className="connection-status">
                    {isConnected ? (
                        <>
                            <Wifi size={14} className="icon-connected" />
                            <span className="status-text connected">Connected</span>
                        </>
                    ) : (
                        <>
                            <WifiOff size={14} className="icon-disconnected" />
                            <span className="status-text disconnected">Offline</span>
                        </>
                    )}
                </div>
            </div>

            {/* Messages Area */}
            <div className="messages-area">
                {isEmpty ? (
                    <div className="welcome-screen">
                        <div className="welcome-icon">🐘</div>
                        <h2 className="welcome-title">PgOps Agent</h2>
                        <p className="welcome-subtitle">
                            Your AI-powered PostgreSQL infrastructure assistant. Ask me anything about your
                            database health, backups, metrics, or infrastructure.
                        </p>

                        <div className="starter-grid">
                            {STARTER_PROMPTS.map((prompt, i) => (
                                <button
                                    key={i}
                                    className="starter-card"
                                    onClick={() => onSendMessage(prompt)}
                                >
                                    <Database size={16} className="starter-icon" />
                                    <span>{prompt}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                    <>
                        {messages.map((msg) => (
                            <MessageBubble key={msg.id} message={msg} />
                        ))}

                        {isLoading && (
                            <div className="thinking-bubble">
                                <div className="avatar assistant-avatar">🤖</div>
                                <div className="thinking-content">
                                    <span className="thinking-label">PgOps Agent is thinking</span>
                                    <div className="thinking-dots">
                                        <span></span>
                                        <span></span>
                                        <span></span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}

                <div ref={bottomRef} />
            </div>
        </div>
    );
};

export default ChatWindow;
