import { Router } from 'express';
import { getActiveIncidents, getIncidentHistory, approvePlaybookAction, dismissIncident } from '../../incident/monitor.js';
import SIGNALS from '../../incident/signals.js';
import { getAllPlaybooks } from '../../incident/playbooks/index.js';

const router = Router();

/** GET /api/incidents — active + recent history */
router.get('/', (_req, res) => {
    res.json({
        active: getActiveIncidents(),
        history: getIncidentHistory().slice(0, 20),
    });
});

/** GET /api/incidents/signals — all signal definitions */
router.get('/signals', (_req, res) => {
    res.json({ signals: SIGNALS, count: SIGNALS.length });
});

/** GET /api/incidents/playbooks — all playbook definitions */
router.get('/playbooks', (_req, res) => {
    res.json({ playbooks: getAllPlaybooks() });
});

/** GET /api/incidents/:id — single incident */
router.get('/:id', (req, res) => {
    const all = [...getActiveIncidents(), ...getIncidentHistory()];
    const incident = all.find((i) => i.id === req.params.id);
    if (!incident) return res.status(404).json({ error: 'Incident not found' });
    res.json({ incident });
});

/** POST /api/incidents/:id/approve — approve a playbook action */
router.post('/:id/approve', (req, res) => {
    const { actionId } = req.body;
    if (!actionId) return res.status(400).json({ error: 'actionId required' });
    const ok = approvePlaybookAction(req.params.id, actionId);
    if (!ok) return res.status(404).json({ error: 'Incident not found' });
    res.json({ success: true, message: `Action ${actionId} approved` });
});

/** POST /api/incidents/:id/dismiss — dismiss a false-positive */
router.post('/:id/dismiss', (req, res) => {
    const ok = dismissIncident(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Incident not found' });
    res.json({ success: true, message: 'Incident dismissed' });
});

export default router;
