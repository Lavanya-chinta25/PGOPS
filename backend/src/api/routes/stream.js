import { Router } from 'express';
import { incidentEvents, getActiveIncidents } from '../../incident/monitor.js';
import logger from '../middleware/logger.js';

const router = Router();

/** SSE helper */
const sseSetup = (res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();
};

const send = (res, event, data) => {
    if (res.writableEnded) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
};

/**
 * GET /api/stream/incidents — SSE stream of all incident events.
 * Sends current active incidents on connect, then streams new/resolved events.
 */
router.get('/incidents', (req, res) => {
    sseSetup(res);
    logger.info('SSE client connected for incidents', { ip: req.ip });

    // Send current state immediately
    send(res, 'snapshot', { active: getActiveIncidents() });

    const onNew = (inc) => send(res, 'incident:new', inc);
    const onResolved = (inc) => send(res, 'incident:resolved', inc);
    const onApproved = (data) => send(res, 'incident:action_approved', data);

    incidentEvents.on('incident:new', onNew);
    incidentEvents.on('incident:resolved', onResolved);
    incidentEvents.on('incident:action_approved', onApproved);

    // Heartbeat every 15s
    const heartbeat = setInterval(() => send(res, 'ping', { ts: Date.now() }), 15000);

    req.on('close', () => {
        clearInterval(heartbeat);
        incidentEvents.off('incident:new', onNew);
        incidentEvents.off('incident:resolved', onResolved);
        incidentEvents.off('incident:action_approved', onApproved);
        logger.info('SSE client disconnected from incidents', { ip: req.ip });
    });
});

export default router;
