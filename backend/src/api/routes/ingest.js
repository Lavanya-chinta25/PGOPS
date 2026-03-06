import express from 'express';
import multer from 'multer';
import path from 'path';
import os from 'os';
import { Chroma } from '@langchain/community/vectorstores/chroma';
import { ingestFile, ingestDirectory } from '../../rag/ingestor.js';
import { getEmbeddings } from '../../rag/embeddings.js';
import config from '../../config/index.js';
import logger from '../middleware/logger.js';

const router = express.Router();

/** Multer configuration — store files in OS temp dir */
const upload = multer({
    dest: os.tmpdir(),
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max
    fileFilter: (_req, file, cb) => {
        const allowed = ['.pdf', '.md', '.txt', '.log', '.tf', '.tfvars', '.json', '.sql'];
        const ext = path.extname(file.originalname).toLowerCase();
        if (allowed.includes(ext)) {
            cb(null, true);
        } else {
            cb(new Error(`File type ${ext} is not supported. Allowed: ${allowed.join(', ')}`));
        }
    },
});

/**
 * POST /api/ingest
 * Ingest documents into ChromaDB.
 *
 * Accepts either:
 * - Multipart file upload (field: "file")
 * - JSON body with { dirPath: string }
 */
router.post('/', upload.single('file'), async (req, res, next) => {
    try {
        let result;

        if (req.file) {
            // File upload path
            const originalName = req.file.originalname;
            const tmpPath = req.file.path;

            // Rename tmp file to preserve original extension for type detection
            const ext = path.extname(originalName).toLowerCase();
            const renamedPath = `${tmpPath}${ext}`;
            const fs = await import('fs/promises');
            await fs.rename(tmpPath, renamedPath);

            logger.info('Ingesting uploaded file', { fileName: originalName });
            result = await ingestFile(renamedPath);

            // Clean up temp file
            await fs.unlink(renamedPath).catch(() => { });
        } else if (req.body.dirPath) {
            // Directory ingestion path
            const dirPath = path.resolve(req.body.dirPath);
            logger.info('Ingesting directory', { dirPath });
            result = await ingestDirectory(dirPath);
        } else {
            return res.status(400).json({
                success: false,
                error: { message: 'Provide either a file upload or a "dirPath" in the request body.' },
            });
        }

        logger.info('Ingestion complete', result);
        res.json({ success: true, ...result });
    } catch (err) {
        logger.error('Ingest route error', { error: err.message });
        next(err);
    }
});

/**
 * GET /api/ingest/status
 * Returns ChromaDB collection statistics.
 */
router.get('/status', async (req, res, next) => {
    try {
        const embeddings = getEmbeddings();
        const vectorStore = await Chroma.fromExistingCollection(embeddings, {
            collectionName: config.chroma.collection,
            url: config.chroma.url,
        }).catch(() => null);

        if (!vectorStore) {
            return res.json({
                success: true,
                status: 'empty',
                collection: config.chroma.collection,
                documentCount: 0,
                message: 'Collection does not exist yet. Ingest some documents first.',
            });
        }

        const collection = vectorStore.collection;
        const count = await collection.count();

        res.json({
            success: true,
            status: 'active',
            collection: config.chroma.collection,
            chromaUrl: config.chroma.url,
            documentCount: count,
        });
    } catch (err) {
        logger.error('Ingest status error', { error: err.message });
        next(err);
    }
});

export default router;
