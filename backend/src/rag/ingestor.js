import fs from 'fs/promises';
import path from 'path';
import { Chroma } from '@langchain/community/vectorstores/chroma';
import { Document } from '@langchain/core/documents';
// Import directly from lib/ to bypass pdf-parse's broken top-level index.js
// which tries to read a test PDF file at require() time (known upstream bug).
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse/lib/pdf-parse.js');
import { getEmbeddings } from './embeddings.js';
import { chunkText } from './splitter.js';
import config from '../config/index.js';
import logger from '../api/middleware/logger.js';

/** Map of file extensions to their source type tags */
const SOURCE_TYPES = {
    '.tf': 'terraform',
    '.tfvars': 'terraform',
    '.log': 'pgbackrest',
    '.txt': 'general',
    '.json': 'prometheus',
    '.md': 'runbook',
    '.pdf': 'runbook',
    '.sql': 'postgres_logs',
};

/**
 * Determines the source type and splitter strategy for a given file extension.
 * @param {string} ext - File extension (e.g., '.tf')
 * @returns {{ source: string, splitterType: string }}
 */
const getFileMetadata = (ext) => {
    const source = SOURCE_TYPES[ext] || 'general';
    const splitterType = ext === '.tf' || ext === '.tfvars' ? 'terraform' : ext === '.log' ? 'log' : 'default';
    return { source, splitterType };
};

/**
 * Reads and parses a single file into raw text content.
 * Supports plain text, JSON, Markdown, PDF, and SQL files.
 *
 * @param {string} filePath - Absolute path to the file
 * @returns {Promise<string>} Text content of the file
 */
const readFile = async (filePath) => {
    const ext = path.extname(filePath).toLowerCase();

    if (ext === '.pdf') {
        const buffer = await fs.readFile(filePath);
        const parsed = await pdfParse(buffer);
        return parsed.text;
    }

    if (ext === '.json') {
        const raw = await fs.readFile(filePath, 'utf-8');
        try {
            const parsed = JSON.parse(raw);
            return JSON.stringify(parsed, null, 2);
        } catch {
            return raw;
        }
    }

    return fs.readFile(filePath, 'utf-8');
};

/**
 * Gets or creates the ChromaDB vector store.
 * Throws a friendly error if ChromaDB is not reachable.
 * @returns {Promise<Chroma>}
 */
const getOrCreateVectorStore = async (embeddings) => {
    try {
        return await Chroma.fromExistingCollection(embeddings, {
            collectionName: config.chroma.collection,
            url: config.chroma.url,
        });
    } catch {
        try {
            return new Chroma(embeddings, {
                collectionName: config.chroma.collection,
                url: config.chroma.url,
            });
        } catch (err) {
            throw new Error(
                `ChromaDB is not reachable at ${config.chroma.url}. ` +
                `Start it with: docker-compose up chromadb -d`
            );
        }
    }
};

/**
 * Ingests a single file into the ChromaDB vector store.
 * Automatically detects file type and applies appropriate chunking strategy.
 *
 * @param {string} filePath - Absolute path to the file to ingest
 * @returns {Promise<{ success: boolean, documentsAdded: number, source: string, file: string }>}
 */
export const ingestFile = async (filePath) => {
    const ext = path.extname(filePath).toLowerCase();
    const { source, splitterType } = getFileMetadata(ext);
    const fileName = path.basename(filePath);

    logger.info('Ingesting file', { filePath, source, splitterType });

    const text = await readFile(filePath);

    if (!text || text.trim().length === 0) {
        logger.warn('File is empty, skipping', { filePath });
        return { success: true, documentsAdded: 0, source, file: fileName };
    }

    const metadata = {
        source,
        fileName,
        filePath,
        ingestedAt: new Date().toISOString(),
    };

    const chunks = await chunkText(text, metadata, splitterType);

    if (chunks.length === 0) {
        return { success: true, documentsAdded: 0, source, file: fileName };
    }

    const embeddings = getEmbeddings();
    const vectorStore = await getOrCreateVectorStore(embeddings);

    await vectorStore.addDocuments(chunks);

    logger.info('File ingested successfully', {
        filePath,
        chunksAdded: chunks.length,
        source,
    });

    return { success: true, documentsAdded: chunks.length, source, file: fileName };
};

/**
 * Recursively ingests all supported files from a directory.
 *
 * @param {string} dirPath - Directory path to scan for files
 * @returns {Promise<{ success: boolean, totalDocumentsAdded: number, sources: object, files: string[] }>}
 */
export const ingestDirectory = async (dirPath) => {
    const SUPPORTED_EXTENSIONS = new Set(Object.keys(SOURCE_TYPES));

    const results = {
        success: true,
        totalDocumentsAdded: 0,
        sources: {},
        files: [],
        errors: [],
    };

    const walkDir = async (currentPath) => {
        let entries;
        try {
            entries = await fs.readdir(currentPath, { withFileTypes: true });
        } catch (err) {
            logger.error('Cannot read directory', { path: currentPath, error: err.message });
            return;
        }

        for (const entry of entries) {
            const fullPath = path.join(currentPath, entry.name);

            // Skip hidden files and .gitkeep
            if (entry.name.startsWith('.') || entry.name === '.gitkeep') continue;

            if (entry.isDirectory()) {
                await walkDir(fullPath);
            } else if (entry.isFile()) {
                const ext = path.extname(entry.name).toLowerCase();
                if (!SUPPORTED_EXTENSIONS.has(ext)) continue;

                try {
                    const result = await ingestFile(fullPath);
                    results.totalDocumentsAdded += result.documentsAdded;
                    results.files.push(result.file);
                    results.sources[result.source] = (results.sources[result.source] || 0) + result.documentsAdded;
                } catch (err) {
                    logger.error('Failed to ingest file', { file: fullPath, error: err.message });
                    results.errors.push({ file: fullPath, error: err.message });
                }
            }
        }
    };

    await walkDir(dirPath);
    return results;
};

export default { ingestFile, ingestDirectory };
