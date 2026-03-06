import { HuggingFaceTransformersEmbeddings } from '@langchain/community/embeddings/huggingface_transformers';

let embeddingsInstance = null;

/**
 * Returns a singleton HuggingFace Transformers embeddings instance.
 * Uses Xenova/all-MiniLM-L6-v2 — a lightweight ONNX model that runs fully locally
 * without any API keys. 384-dimensional embeddings.
 *
 * @returns {HuggingFaceTransformersEmbeddings}
 */
export const getEmbeddings = () => {
    if (!embeddingsInstance) {
        embeddingsInstance = new HuggingFaceTransformersEmbeddings({
            modelName: 'Xenova/all-MiniLM-L6-v2',
        });
    }
    return embeddingsInstance;
};

export default getEmbeddings;
