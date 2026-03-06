import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { runAgent } from '../../agent/agent.js';
import logger from '../middleware/logger.js';

const router = Router();

const demoLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: parseInt(process.env.DEMO_RATE_LIMIT_PER_HOUR ?? '60'),
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: 'Too many demo requests. Please try again later.' },
});

// Pre-seeded demo context shown at start
const DEMO_PREFIX =
    '[DEMO MODE] This is a demonstration against a sample PostgreSQL schema. ' +
    'Showing dev environment data only. ';

/** POST /api/demo — rate-limited demo chat */
router.post('/', demoLimiter, async (req, res, next) => {
    try {
        const { message } = req.body;
        if (!message?.trim()) return res.status(400).json({ error: 'message is required' });

        logger.info('Demo request', { messageLength: message.length });

        const result = await runAgent(DEMO_PREFIX + message, `demo-${Date.now()}`);

        res.json({
            success: true,
            response: result.response,
            toolsUsed: result.toolsUsed,
            demo: true,
        });
    } catch (err) {
        next(err);
    }
});

export default router;
