import dotenv from 'dotenv';
dotenv.config();

/**
 * Central application configuration loaded from environment variables.
 */
const config = {
  // LLM
  groq: {
    apiKey: process.env.GROQ_API_KEY || '',
    model: process.env.GROQ_MODEL || 'llama3-70b-8192',
    temperature: parseFloat(process.env.GROQ_TEMPERATURE || '0.2'),
  },

  // ChromaDB
  chroma: {
    url: process.env.CHROMA_URL || 'http://localhost:8000',
    collection: process.env.CHROMA_COLLECTION || 'pgops_knowledge',
  },

  // PostgreSQL
  postgres: {
    connectionString:
      process.env.PG_CONNECTION_STRING ||
      'postgresql://appuser:AppUser123!@localhost:5432/appdb',
  },

  // Prometheus
  prometheus: {
    url: process.env.PROMETHEUS_URL || 'http://localhost:9090',
  },

  // pgBackRest
  pgbackrest: {
    stanza: process.env.PGBACKREST_STANZA || 'appdb',
  },

  // Terraform
  terraform: {
    dir: process.env.TERRAFORM_DIR || './data/terraform',
  },

  // App
  app: {
    port: parseInt(process.env.PORT || '3001', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  },
};

export default config;
