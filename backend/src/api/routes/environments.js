import { Router } from 'express';
import { getAllProfiles, getProfile } from '../../environments/index.js';

const router = Router();

/** GET /api/environments — list all environment profiles */
router.get('/', (_req, res) => {
    const profiles = getAllProfiles().map((p) => ({
        name: p.name,
        label: p.label,
        color: p.color,
        postgresql: { port: p.postgresql.port, dbName: p.postgresql.dbName, maxConnections: p.postgresql.maxConnections },
        pgbackrest: { stanza: p.pgbackrest.defaultStanza, schedule: p.pgbackrest.backupSchedule },
        monitoring: p.monitoring,
    }));
    res.json({ environments: profiles });
});

/** GET /api/environments/:name — get a single profile */
router.get('/:name', (req, res) => {
    try {
        const profile = getProfile(req.params.name);
        res.json({ environment: profile });
    } catch (err) {
        res.status(404).json({ error: err.message });
    }
});

export default router;
