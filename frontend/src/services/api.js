import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const api = axios.create({
    baseURL: BASE_URL,
    timeout: 120000, // 2 minutes for agent reasoning
    headers: { 'Content-Type': 'application/json' },
});

// Response interceptor for unified error handling
api.interceptors.response.use(
    (response) => response.data,
    (error) => {
        const message =
            error.response?.data?.error?.message ||
            error.message ||
            'Network error — is the backend running?';
        return Promise.reject(new Error(message));
    }
);

/**
 * Sends a chat message to the PgOps Agent.
 *
 * @param {{ message: string, sessionId: string }} payload
 * @returns {Promise<{ response: string, toolsUsed: string[], sessionId: string }>}
 */
export const sendChatMessage = (payload) => api.post('/api/chat', payload);

/**
 * Ingest a file into ChromaDB.
 *
 * @param {File} file - File object from input[type=file]
 * @returns {Promise<{ success: boolean, documentsAdded: number, source: string }>}
 */
export const ingestFile = (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/api/ingest', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });
};

/**
 * Ingest a directory path on the server.
 *
 * @param {string} dirPath - Server-side path to ingest
 * @returns {Promise<{ success: boolean, totalDocumentsAdded: number, sources: object }>}
 */
export const ingestDirectory = (dirPath) =>
    api.post('/api/ingest', { dirPath });

/**
 * Get ChromaDB collection status.
 *
 * @returns {Promise<{ documentCount: number, collection: string, status: string }>}
 */
export const getIngestStatus = () => api.get('/api/ingest/status');

/**
 * Get backend health status.
 *
 * @returns {Promise<{ status: string, checks: object }>}
 */
export const getHealth = () => api.get('/api/health');

export default api;
