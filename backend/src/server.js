import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

import config from './config/index.js';
import { requestLogger } from './api/middleware/logger.js';
import errorHandler from './api/middleware/errorHandler.js';
import chatRouter from './api/routes/chat.js';
import ingestRouter from './api/routes/ingest.js';
import healthRouter from './api/routes/health.js';
import environmentsRouter from './api/routes/environments.js';
import incidentsRouter from './api/routes/incidents.js';
import performanceRouter from './api/routes/performance.js';
import demoRouter from './api/routes/demo.js';
import streamRouter from './api/routes/stream.js';
import { startMonitor } from './incident/monitor.js';
import logger from './api/middleware/logger.js';

const app = express();

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(
    cors({
        origin: config.app.frontendUrl,
        methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        credentials: true,
    })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(requestLogger);

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/health', healthRouter);
app.use('/api/chat', chatRouter);
app.use('/api/ingest', ingestRouter);
app.use('/api/environments', environmentsRouter);
app.use('/api/incidents', incidentsRouter);
app.use('/api/performance', performanceRouter);
app.use('/api/demo', demoRouter);
app.use('/api/stream', streamRouter);

// 404 handler for unknown routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: { message: `Route ${req.method} ${req.originalUrl} not found.` },
    });
});

// Global error handler (must be last)
app.use(errorHandler);

// ─── Startup ──────────────────────────────────────────────────────────────────
const startServer = async () => {
    const port = config.app.port;

    app.listen(port, async () => {
        logger.info('🐘 PgOps Agent Backend started', {
            port,
            environment: config.app.nodeEnv,
            frontendUrl: config.app.frontendUrl,
            model: config.groq.model,
        });

        // Check ChromaDB on startup
        try {
            const { Chroma } = await import('@langchain/community/vectorstores/chroma');
            const { getEmbeddings } = await import('./rag/embeddings.js');
            const embeddings = getEmbeddings();

            const vectorStore = await Chroma.fromExistingCollection(embeddings, {
                collectionName: config.chroma.collection,
                url: config.chroma.url,
            }).catch(() => null);

            if (vectorStore) {
                const count = await vectorStore.collection.count();
                logger.info('ChromaDB connected', {
                    url: config.chroma.url,
                    collection: config.chroma.collection,
                    documentCount: count,
                });
            } else {
                logger.warn('ChromaDB collection empty or not yet created', {
                    url: config.chroma.url,
                    collection: config.chroma.collection,
                    hint: 'POST /api/ingest to add documents',
                });
            }
        } catch (err) {
            logger.error('ChromaDB connection failed on startup', {
                error: err.message,
                hint: 'Run: docker-compose up chromadb -d',
            });
        }
        // Start incident monitor
        startMonitor();
    });
};

startServer().catch((err) => {
    logger.error('Fatal startup error', { error: err.message });
    process.exit(1);
});

export default app;
