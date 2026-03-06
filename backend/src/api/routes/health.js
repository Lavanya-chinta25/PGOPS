import express from 'express';
import { Chroma } from '@langchain/community/vectorstores/chroma';
import { getEmbeddings } from '../../rag/embeddings.js';
import config from '../../config/index.js';
import logger from '../middleware/logger.js';

const router = express.Router();

/**
 * GET /api/health
 * Returns application health status including ChromaDB connectivity.
 */
router.get('/', async (req, res) => {
    const health = {
        status: 'ok',
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        service: 'pgops-agent-backend',
        checks: {
            chromadb: { status: 'unknown', url: config.chroma.url },
            llm: { status: 'configured', model: config.groq.model },
        },
    };

    // Check ChromaDB connectivity
    try {
        const embeddings = getEmbeddings();
        const vectorStore = await Chroma.fromExistingCollection(embeddings, {
            collectionName: config.chroma.collection,
            url: config.chroma.url,
        }).catch(() => null);

        if (vectorStore) {
            const count = await vectorStore.collection.count();
            health.checks.chromadb = {
                status: 'connected',
                url: config.chroma.url,
                collection: config.chroma.collection,
                documentCount: count,
            };
        } else {
            health.checks.chromadb = {
                status: 'empty_collection',
                url: config.chroma.url,
                message: 'Connected but collection is empty or does not exist.',
            };
        }
    } catch (err) {
        health.checks.chromadb = {
            status: 'error',
            url: config.chroma.url,
            error: err.message,
        };
        health.status = 'degraded';
    }

    const httpStatus = health.status === 'ok' || health.status === 'degraded' ? 200 : 503;
    res.status(httpStatus).json(health);
});

export default router;
