import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { ChevronDown, ChevronUp, Wrench, BookOpen } from 'lucide-react';
import SourcePanel from './SourcePanel';

const TOOL_LABELS = {
    knowledge_base: { label: 'Knowledge Base', color: '#a78bfa', icon: '📚' },
    postgresql_query: { label: 'PostgreSQL', color: '#34d399', icon: '🐘' },
    prometheus_query: { label: 'Prometheus', color: '#fb923c', icon: '📊' },
    pgbackrest_status: { label: 'pgBackRest', color: '#c084fc', icon: '💾' },
    terraform_state: { label: 'Terraform', color: '#60a5fa', icon: '🏗️' },
    shell_command: { label: 'Shell', color: '#94a3b8', icon: '💻' },
};

/**
 * MessageBubble — renders a single chat message with markdown and optional source panel.
 *
 * @param {{ message: { id, role, content, toolsUsed, timestamp, isError } }} props
 */
const MessageBubble = ({ message }) => {
    const [showSources, setShowSources] = useState(false);
    const isUser = message.role === 'user';
    const hasTools = message.toolsUsed && message.toolsUsed.length > 0;

    const formatTime = (iso) => {
        return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className={`message-row ${isUser ? 'user-row' : 'assistant-row'}`}>
            {!isUser && <div className="avatar assistant-avatar">🤖</div>}

            <div className={`message-content ${isUser ? 'user-content' : 'assistant-content'} ${message.isError ? 'error-content' : ''}`}>
                {isUser ? (
                    <p className="user-text">{message.content}</p>
                ) : (
                    <div className="markdown-body">
                        <ReactMarkdown
                            components={{
                                code({ node, inline, className, children, ...props }) {
                                    const match = /language-(\w+)/.exec(className || '');
                                    return !inline && match ? (
                                        <SyntaxHighlighter
                                            style={vscDarkPlus}
                                            language={match[1]}
                                            PreTag="div"
                                            className="code-block"
                                            {...props}
                                        >
                                            {String(children).replace(/\n$/, '')}
                                        </SyntaxHighlighter>
                                    ) : (
                                        <code className="inline-code" {...props}>
                                            {children}
                                        </code>
                                    );
                                },
                                table({ children }) {
                                    return <div className="table-wrapper"><table>{children}</table></div>;
                                },
                            }}
                        >
                            {message.content}
                        </ReactMarkdown>
                    </div>
                )}

                <div className="message-footer">
                    <span className="message-time">{formatTime(message.timestamp)}</span>

                    {hasTools && (
                        <div className="tools-badge-row">
                            {message.toolsUsed.map((tool) => {
                                const info = TOOL_LABELS[tool] || { label: tool, color: '#64748b', icon: '🔧' };
                                return (
                                    <span
                                        key={tool}
                                        className="tool-badge"
                                        style={{ borderColor: info.color, color: info.color }}
                                    >
                                        {info.icon} {info.label}
                                    </span>
                                );
                            })}

                            <button
                                className="source-toggle-btn"
                                onClick={() => setShowSources((s) => !s)}
                                aria-expanded={showSources}
                            >
                                {showSources ? (
                                    <><ChevronUp size={12} /> Hide Sources</>
                                ) : (
                                    <><ChevronDown size={12} /> View Sources</>
                                )}
                            </button>
                        </div>
                    )}
                </div>

                {showSources && hasTools && (
                    <SourcePanel toolsUsed={message.toolsUsed} />
                )}
            </div>

            {isUser && <div className="avatar user-avatar">👤</div>}
        </div>
    );
};

export default MessageBubble;
