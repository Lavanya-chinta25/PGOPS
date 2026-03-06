import { Chroma } from '@langchain/community/vectorstores/chroma';
import { HuggingFaceTransformersEmbeddings } from '@langchain/community/embeddings/huggingface_transformers';
import config from './index.js';

/**
 * Creates an embedding model using HuggingFace Transformers (no OpenAI key needed).
 * Uses the lightweight Xenova/all-MiniLM-L6-v2 model running locally via ONNX.
 *
 * @returns {HuggingFaceTransformersEmbeddings} Embedding model instance
 */
export const createEmbeddings = () => {
    return new HuggingFaceTransformersEmbeddings({
        modelName: 'Xenova/all-MiniLM-L6-v2',
    });
};

/**
 * Returns an initialised ChromaDB vector store connected to the configured collection.
 * Creates the collection if it does not exist.
 *
 * @returns {Promise<Chroma>} ChromaDB vector store instance
 */
export const getVectorStore = async () => {
    const embeddings = createEmbeddings();

    const vectorStore = await Chroma.fromExistingCollection(embeddings, {
        collectionName: config.chroma.collection,
        url: config.chroma.url,
    }).catch(async () => {
        // Collection doesn't exist yet — create an empty one
        return new Chroma(embeddings, {
            collectionName: config.chroma.collection,
            url: config.chroma.url,
        });
    });

    return vectorStore;
};

export default getVectorStore;
