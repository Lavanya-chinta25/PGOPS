import { ChatGroq } from '@langchain/groq';
import config from './index.js';

/**
 * Creates and returns a configured ChatGroq LLM instance.
 * Uses the llama3-70b-8192 model for best agent reasoning.
 *
 * @returns {ChatGroq} Configured LLM instance
 * @throws {Error} if GROQ_API_KEY is not set
 */
export const createLLM = () => {
    if (!config.groq.apiKey) {
        throw new Error(
            'GROQ_API_KEY is not set. Copy .env.example → .env and add your key from https://console.groq.com'
        );
    }

    return new ChatGroq({
        apiKey: config.groq.apiKey,
        model: config.groq.model,
        temperature: config.groq.temperature,
    });
};

/** Lazy singleton — created on first use, not at import time */
let _llm = null;

/**
 * Returns the shared LLM instance, creating it lazily on first call.
 * @returns {ChatGroq}
 */
export const getLLM = () => {
    if (!_llm) _llm = createLLM();
    return _llm;
};

/**
 * Named export `llm` proxies to the lazy getter so existing code using
 * `import { llm }` works without crashing at module load time.
 */
export const llm = new Proxy(
    {},
    {
        get(_, prop) {
            return getLLM()[prop];
        },
    }
);

export default getLLM;
