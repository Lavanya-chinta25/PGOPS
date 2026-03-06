import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { runAgent } from '../../agent/agent.js';
import logger from '../middleware/logger.js';

const router = express.Router();

/**
 * POST /api/chat
 * Sends a message to the PgOps Agent and returns its response.
 *
 * Request body: { message: string, sessionId?: string }
 * Response:     { response: string, toolsUsed: string[], sessionId: string }
 */
router.post('/', async (req, res, next) => {
    try {
        const { message, sessionId } = req.body;

        if (!message || typeof message !== 'string' || message.trim().length === 0) {
            return res.status(400).json({
                success: false,
                error: { message: '"message" field is required and must be a non-empty string.' },
            });
        }

        // Use provided sessionId or generate a new one
        const sid = sessionId || uuidv4();

        logger.info('Chat request received', { sessionId: sid, messageLength: message.length });

        const result = await runAgent(message.trim(), sid);

        res.json({
            success: true,
            response: result.response,
            toolsUsed: result.toolsUsed,
            sessionId: sid,
        });
    } catch (err) {
        logger.error('Chat route error', { error: err.message });
        next(err);
    }
});

/**
 * DELETE /api/chat/:sessionId
 * Clears conversation memory for the given session.
 */
router.delete('/:sessionId', async (req, res, next) => {
    try {
        const { clearSession } = await import('../../agent/agent.js');
        clearSession(req.params.sessionId);
        res.json({ success: true, message: 'Session cleared.' });
    } catch (err) {
        next(err);
    }
});

export default router;
