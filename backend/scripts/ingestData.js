/**
 * Standalone script to batch-ingest all data from the ./data directory.
 * Run with: node scripts/ingestData.js [optional-path]
 *
 * Usage:
 *   node scripts/ingestData.js           # Ingests ./data/*
 *   node scripts/ingestData.js ./mydata  # Ingests custom path
 */
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { ingestDirectory } from '../src/rag/ingestor.js';

dotenv.config({ path: path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.env') });

const dirPath = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data');

console.log(`\n🐘 PgOps Agent — Data Ingestion Script`);
console.log(`📁 Target directory: ${path.resolve(dirPath)}\n`);

const result = await ingestDirectory(path.resolve(dirPath));

console.log('\n✅ Ingestion Complete!');
console.log(`   Total documents added: ${result.totalDocumentsAdded}`);
console.log(`   Files processed: ${result.files.length}`);
console.log(`   Source breakdown:`, result.sources);

if (result.errors && result.errors.length > 0) {
    console.warn(`\n⚠️  Errors (${result.errors.length}):`);
    result.errors.forEach((e) => console.warn(`  - ${e.file}: ${e.error}`));
}
