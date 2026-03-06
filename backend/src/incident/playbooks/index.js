import highConnections from './highConnections.js';
import replicationLag from './replicationLag.js';
import lockWaits from './lockWaits.js';
import diskIO from './diskIO.js';
import slowQueries from './slowQueries.js';
import autovacuum from './autovacuum.js';
import connectionPool from './connectionPool.js';
import diskSpace from './diskSpace.js';

const ALL = [highConnections, replicationLag, lockWaits, diskIO, slowQueries, autovacuum, connectionPool, diskSpace];

/** Map of playbook id → playbook definition */
const registry = new Map(ALL.map((p) => [p.id, p]));

export const getPlaybook = (id) => registry.get(id) ?? null;
export const getAllPlaybooks = () => ALL;

export default { getPlaybook, getAllPlaybooks, registry };
