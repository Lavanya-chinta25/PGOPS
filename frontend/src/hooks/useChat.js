import { useState, useCallback, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { sendChatMessage } from '../services/api';

/**
 * useChat hook — manages chat state, session, and API communication.
 *
 * @returns {{
 *   messages: Array,
 *   isLoading: boolean,
 *   error: string|null,
 *   sessionId: string,
 *   sendMessage: function,
 *   clearChat: function
 * }}
 */
export const useChat = () => {
    const [messages, setMessages] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const sessionIdRef = useRef(uuidv4());

    /**
     * Sends a user message to the backend agent and appends the response.
     * @param {string} text - The user's message text
     */
    const sendMessage = useCallback(async (text) => {
        if (!text || text.trim().length === 0 || isLoading) return;

        const userMessage = {
            id: uuidv4(),
            role: 'user',
            content: text.trim(),
            timestamp: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, userMessage]);
        setIsLoading(true);
        setError(null);

        try {
            const response = await sendChatMessage({
                message: text.trim(),
                sessionId: sessionIdRef.current,
            });

            const agentMessage = {
                id: uuidv4(),
                role: 'assistant',
                content: response.response,
                toolsUsed: response.toolsUsed || [],
                timestamp: new Date().toISOString(),
            };

            setMessages((prev) => [...prev, agentMessage]);
        } catch (err) {
            const errorMessage = {
                id: uuidv4(),
                role: 'assistant',
                content: `❌ **Error:** ${err.message}\n\nPlease make sure the backend is running at \`http://localhost:3001\` and ChromaDB is running via Docker.`,
                toolsUsed: [],
                timestamp: new Date().toISOString(),
                isError: true,
            };
            setMessages((prev) => [...prev, errorMessage]);
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    }, [isLoading]);

    /**
     * Clears all messages and generates a new session ID.
     */
    const clearChat = useCallback(() => {
        setMessages([]);
        setError(null);
        sessionIdRef.current = uuidv4();
    }, []);

    return {
        messages,
        isLoading,
        error,
        sessionId: sessionIdRef.current,
        sendMessage,
        clearChat,
    };
};

export default useChat;
