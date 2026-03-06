import { Router } from 'express';
import { runPerformanceAudit, runQueryAnalysis } from '../../agent/flows/performanceFlow.js';
import logger from '../middleware/logger.js';

const router = Router();

/** POST /api/performance/audit — full 4-analyzer audit */
router.post('/audit', async (req, res, next) => {
    try {
        const env = req.body.environment ?? process.env.ACTIVE_ENVIRONMENT ?? 'dev';
        logger.info('Performance audit requested', { env });
        const report = await runPerformanceAudit(env);
        res.json({ success: true, report });
    } catch (err) {
        next(err);
    }
});

/** POST /api/performance/explain — EXPLAIN a single SQL query */
router.post('/explain', async (req, res, next) => {
    try {
        const { sql, environment } = req.body;
        if (!sql) return res.status(400).json({ error: 'sql is required' });
        const env = environment ?? process.env.ACTIVE_ENVIRONMENT ?? 'dev';
        const result = await runQueryAnalysis(sql, env);
        res.json({ success: true, result });
    } catch (err) {
        next(err);
    }
});

export default router;
