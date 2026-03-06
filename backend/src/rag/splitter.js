import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';

/**
 * Default text splitter configuration for general documents.
 * 1000 char chunks with 200 char overlap for good context continuity.
 */
export const defaultSplitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000,
    chunkOverlap: 200,
    separators: ['\n\n', '\n', '. ', ' ', ''],
});

/**
 * Splitter for PostgreSQL log files — splits on log line boundaries.
 */
export const logSplitter = new RecursiveCharacterTextSplitter({
    chunkSize: 800,
    chunkOverlap: 100,
    separators: ['\n', ''],
});

/**
 * Splitter for Terraform / config files — preserves block structure.
 */
export const terraformSplitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1200,
    chunkOverlap: 150,
    separators: ['\n\n\n', '\n\n', '\n', ''],
});

/**
 * Chunks a string of text using the specified splitter.
 *
 * @param {string} text - The raw text content to chunk
 * @param {object} metadata - Metadata to attach to each chunk
 * @param {'default'|'log'|'terraform'} splitterType - Which splitter to use
 * @returns {Promise<import('langchain/document').Document[]>} Array of Document chunks
 */
export const chunkText = async (text, metadata = {}, splitterType = 'default') => {
    const splitters = {
        default: defaultSplitter,
        log: logSplitter,
        terraform: terraformSplitter,
    };

    const splitter = splitters[splitterType] || defaultSplitter;
    return splitter.createDocuments([text], [metadata]);
};

export default { defaultSplitter, logSplitter, terraformSplitter, chunkText };
