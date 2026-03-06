import React, { useRef, useState, useEffect } from 'react';
import { Send, Loader2 } from 'lucide-react';

const STARTER_PROMPTS = [
    'What is the current PostgreSQL backup status?',
    'Show me the top 5 slowest queries',
    'Is Prometheus scraping all targets?',
    'Explain the Terraform infrastructure',
];

/**
 * InputBar — textarea input with Shift+Enter support and send button.
 *
 * @param {{ onSendMessage: function, isLoading: boolean, isEmpty: boolean }} props
 */
const InputBar = ({ onSendMessage, isLoading, isEmpty }) => {
    const [value, setValue] = useState('');
    const textareaRef = useRef(null);

    // Auto-focus on mount
    useEffect(() => {
        textareaRef.current?.focus();
    }, []);

    const handleSend = () => {
        const trimmed = value.trim();
        if (!trimmed || isLoading) return;
        onSendMessage(trimmed);
        setValue('');
        // Reset textarea height
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    // Auto-grow textarea
    const handleInput = (e) => {
        setValue(e.target.value);
        e.target.style.height = 'auto';
        e.target.style.height = Math.min(e.target.scrollHeight, 200) + 'px';
    };

    return (
        <div className="input-bar-wrapper">
            <div className="input-bar">
                <textarea
                    ref={textareaRef}
                    className="chat-textarea"
                    value={value}
                    onChange={handleInput}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask about your PostgreSQL infrastructure... (Enter to send, Shift+Enter for new line)"
                    rows={1}
                    disabled={isLoading}
                    aria-label="Chat input"
                    id="chat-input"
                />
                <button
                    className={`send-button ${isLoading || !value.trim() ? 'send-disabled' : ''}`}
                    onClick={handleSend}
                    disabled={isLoading || !value.trim()}
                    aria-label="Send message"
                    id="send-button"
                >
                    {isLoading ? (
                        <Loader2 size={20} className="spin" />
                    ) : (
                        <Send size={20} />
                    )}
                </button>
            </div>
            <p className="input-hint">
                ↵ Enter to send · Shift+↵ for new line · Powered by Groq + LangChain.js
            </p>
        </div>
    );
};

export default InputBar;
