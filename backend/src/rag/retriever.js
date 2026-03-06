import { Chroma } from '@langchain/community/vectorstores/chroma';
import { getEmbeddings } from './embeddings.js';
import config from '../config/index.js';
import logger from '../api/middleware/logger.js';

/**
 * Attempts to connect to ChromaDB. Returns null if unavailable (no crash).
 * @returns {Promise<Chroma|null>}
 */
const tryGetVectorStore = async () => {
    try {
        const embeddings = getEmbeddings();
        return await Chroma.fromExistingCollection(embeddings, {
            collectionName: config.chroma.collection,
            url: config.chroma.url,
        });
    } catch {
        return null;
    }
};

/**
 * Returns a ChromaDB vector store retriever.
 * Returns null gracefully if ChromaDB is not running.
 *
 * @param {object|null} filter - Optional ChromaDB where filter
 * @returns {Promise<import('@langchain/core/vectorstores').VectorStoreRetriever|null>}
 */
export const getRetriever = async (filter = null) => {
    const vectorStore = await tryGetVectorStore();
    if (!vectorStore) {
        logger.warn('ChromaDB unavailable — retriever not available');
        return null;
    }

    const retrieverOptions = { k: 5 };
    if (filter && Object.keys(filter).length > 0) {
        retrieverOptions.filter = filter;
    }

    logger.debug('Created ChromaDB retriever', { filter, k: retrieverOptions.k });
    return vectorStore.asRetriever(retrieverOptions);
};

/**
 * Performs a similarity search. Returns [] gracefully if ChromaDB is not running.
 *
 * @param {string} query - Natural language query
 * @param {number} k - Number of documents to retrieve (default: 5)
 * @param {object|null} filter - Optional metadata filter
 * @returns {Promise<import('@langchain/core/documents').Document[]>}
 */
export const similaritySearch = async (query, k = 5, filter = null) => {
    const vectorStore = await tryGetVectorStore();
    if (!vectorStore) {
        logger.warn('ChromaDB unavailable — similarity search skipped', { query });
        return [];
    }

    const searchOptions = filter ? { filter } : {};
    return vectorStore.similaritySearch(query, k, searchOptions);
};

export default { getRetriever, similaritySearch };
