import { createReactAgent, AgentExecutor } from '@langchain/classic/agents';
import { ChatPromptTemplate, MessagesPlaceholder } from '@langchain/core/prompts';
import { BufferMemory } from '@langchain/classic/memory';
import { DynamicTool } from '@langchain/core/tools';
import { llm } from '../config/llm.js';
import { similaritySearch } from '../rag/retriever.js';
import { psqlTool } from './tools/psqlTool.js';
import { prometheusTool } from './tools/prometheusTool.js';
import { pgbackrestTool } from './tools/pgbackrestTool.js';
import { shellTool } from './tools/shellTool.js';
import { indexAdvisorTool } from './tools/indexAdvisorTool.js';
import { queryAnalyzerTool } from './tools/queryAnalyzerTool.js';
import { vacuumAdvisorTool } from './tools/vacuumAdvisorTool.js';
import { connectionPoolTool } from './tools/connectionPoolTool.js';
import { bloatDetectorTool } from './tools/bloatDetectorTool.js';
import { costAdvisorTool } from './tools/costAdvisorTool.js';
import { incidentTool } from './tools/incidentTool.js';
import { SYSTEM_PROMPT } from './prompts/systemPrompt.js';
import logger from '../api/middleware/logger.js';

/** In-memory session storage: sessionId → BufferMemory */
const sessionMemories = new Map();

const getSessionMemory = (sessionId) => {
    if (!sessionMemories.has(sessionId)) {
        sessionMemories.set(sessionId, new BufferMemory({
            memoryKey: 'chat_history',
            returnMessages: true,
            inputKey: 'input',
            outputKey: 'output',
        }));
    }
    return sessionMemories.get(sessionId);
};

/** Knowledge base RAG tool — wraps ChromaDB similarity search */
const knowledgeBaseTool = new DynamicTool({
    name: 'knowledge_base',
    description:
        'Search the infrastructure knowledge base including runbooks, pgBackRest guides, Prometheus dashboards, and PostgreSQL best practices. ' +
        'Input should be a natural language search query describing what you are looking for.',
    func: async (query) => {
        try {
            if (!query?.trim()) return 'Error: Search query must be a non-empty string.';
            logger.info('Searching knowledge base', { query: query.substring(0, 200) });
            const docs = await similaritySearch(query, 5);
            if (!docs || docs.length === 0) {
                return 'No relevant documents found. Try ingesting runbooks via POST /api/ingest first.';
            }
            return docs.map((doc, i) => {
                const meta = doc.metadata ?? {};
                return `[Source ${i + 1}: ${meta.source ?? 'unknown'} | ${meta.fileName ?? 'unknown'}]\n${doc.pageContent}`;
            }).join('\n\n---\n\n');
        } catch (err) {
            return `Knowledge base error: ${err.message}. ChromaDB may not be running.`;
        }
    },
});

/** All tools available to the agent */
const tools = [
    knowledgeBaseTool,
    psqlTool,
    prometheusTool,
    pgbackrestTool,
    shellTool,
    indexAdvisorTool,
    queryAnalyzerTool,
    vacuumAdvisorTool,
    connectionPoolTool,
    bloatDetectorTool,
    costAdvisorTool,
    incidentTool,
];

/**
 * Creates the ReAct agent prompt.
 * @langchain/classic's createReactAgent requires {tools}, {tool_names}, {input}, {agent_scratchpad} in the template.
 */
const createAgentPrompt = () => {
    return ChatPromptTemplate.fromMessages([
        [
            'system',
            `${SYSTEM_PROMPT}

You have access to the following tools:

{tools}

Use the following format EXACTLY:

Question: the input question you must answer
Thought: you should always think about what to do
Action: the action to take, should be one of [{tool_names}]
Action Input: the input to the action
Observation: the result of the action
... (this Thought/Action/Action Input/Observation can repeat N times)
Thought: I now know the final answer
Final Answer: the final answer to the original input question`,
        ],
        new MessagesPlaceholder('chat_history'),
        ['human', '{input}'],
        new MessagesPlaceholder('agent_scratchpad'),
    ]);
};

/**
 * Runs the PgOps Agent with full tool set and session memory.
 *
 * @param {string} userMessage
 * @param {string} sessionId
 * @returns {Promise<{ response: string, toolsUsed: string[], sessionId: string }>}
 */
export const runAgent = async (userMessage, sessionId) => {
    if (!userMessage?.trim()) throw new Error('User message cannot be empty.');

    logger.info('Running agent', { sessionId, messageLength: userMessage.length });

    const memory = getSessionMemory(sessionId);
    const prompt = createAgentPrompt();

    let agent;
    try {
        agent = await createReactAgent({ llm, tools, prompt });
    } catch (err) {
        throw new Error(`Failed to create agent: ${err.message}`);
    }

    const executor = new AgentExecutor({
        agent,
        tools,
        memory,
        verbose: process.env.NODE_ENV === 'development',
        maxIterations: 10,
        handleParsingErrors: (err) => {
            logger.warn('Agent parsing error', { error: err.message });
            return `I encountered a formatting issue. Let me answer directly: ${err.message}`;
        },
    });

    const toolsUsed = [];
    const callbackHandler = {
        handleToolStart: (tool) => {
            if (tool.name && !toolsUsed.includes(tool.name)) toolsUsed.push(tool.name);
        },
    };

    try {
        const result = await executor.invoke(
            { input: userMessage },
            { callbacks: [callbackHandler] }
        );
        logger.info('Agent completed', { sessionId, toolsUsed });
        return { response: result.output, toolsUsed, sessionId };
    } catch (err) {
        logger.error('Agent execution error', { sessionId, error: err.message });
        throw new Error(`Agent failed: ${err.message}`);
    }
};

export const clearSession = (sessionId) => {
    sessionMemories.delete(sessionId);
    logger.info('Session cleared', { sessionId });
};

export default { runAgent, clearSession };
