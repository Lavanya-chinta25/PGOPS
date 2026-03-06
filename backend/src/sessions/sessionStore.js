import logger from '../api/middleware/logger.js';

const TTL_MS = parseInt(process.env.SESSION_TTL_MINUTES || '30') * 60 * 1000;

/**
 * In-memory session store with TTL expiry.
 * Stores per-session flow state (setup progress, confirmation state, etc).
 *
 * Shape per session:
 *   { data: object, expiresAt: number }
 */
const store = new Map();

/** Returns session data or null if missing/expired */
export const get = (sessionId) => {
    const entry = store.get(sessionId);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
        store.delete(sessionId);
        return null;
    }
    // Refresh TTL on access
    entry.expiresAt = Date.now() + TTL_MS;
    return entry.data;
};

/** Upserts session data, refreshing the TTL */
export const set = (sessionId, data) => {
    store.set(sessionId, { data, expiresAt: Date.now() + TTL_MS });
};

/** Merges partial data into an existing session */
export const merge = (sessionId, partial) => {
    const existing = get(sessionId) || {};
    set(sessionId, { ...existing, ...partial });
};

/** Deletes a session */
export const del = (sessionId) => {
    store.delete(sessionId);
};

/** Returns all active (non-expired) session IDs */
export const activeIds = () => {
    const now = Date.now();
    return [...store.keys()].filter((id) => (store.get(id)?.expiresAt ?? 0) > now);
};

/** Removes all expired sessions. Run on a schedule. */
export const cleanup = () => {
    const now = Date.now();
    let removed = 0;
    for (const [id, entry] of store) {
        if (now > entry.expiresAt) {
            store.delete(id);
            removed++;
        }
    }
    if (removed > 0) logger.debug('Session cleanup', { removed, remaining: store.size });
};

// Run cleanup every 5 minutes
setInterval(cleanup, 5 * 60 * 1000);

export default { get, set, merge, del, activeIds, cleanup };
