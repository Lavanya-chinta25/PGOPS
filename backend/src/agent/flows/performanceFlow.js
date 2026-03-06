/**
 * Performance orchestration flow.
 * Chains: queryAnalyzer → indexAdvisor → vacuumAdvisor → combined report.
 */
import { analyzeQuery } from '../../performance/queryAnalyzer.js';
import { getIndexRecommendations } from '../../performance/indexAdvisor.js';
import { getVacuumRecommendations } from '../../performance/vacuumAnalyzer.js';
import { analyzeConnections } from '../../performance/connectionAnalyzer.js';
import { getResourceStats } from '../../performance/resourceAdvisor.js';
import logger from '../../api/middleware/logger.js';

/**
 * Runs a full performance audit across all analyzers.
 * @param {string} environment - 'dev' | 'staging' | 'prod'
 * @returns {Promise<{ indexes, vacuum, connections, resources, summary, generatedAt }>}
 */
export const runPerformanceAudit = async (environment = 'dev') => {
    logger.info('Starting performance audit', { environment });

    const [indexes, vacuum, connections, resources] = await Promise.allSettled([
        getIndexRecommendations(environment),
        getVacuumRecommendations(environment),
        analyzeConnections(environment),
        getResourceStats(environment),
    ]);

    const resolve = (result, label) => {
        if (result.status === 'fulfilled') return result.value;
        logger.warn(`Performance audit: ${label} failed`, { error: result.reason?.message });
        return { error: result.reason?.message, unavailable: true };
    };

    const indexData = resolve(indexes, 'indexAdvisor');
    const vacuumData = resolve(vacuum, 'vacuumAdvisor');
    const connectionData = resolve(connections, 'connectionAnalyzer');
    const resourceData = resolve(resources, 'resourceAdvisor');

    // Build summary
    const summaryPoints = [];
    if (!indexData.unavailable && indexData.missingIndexes?.length)
        summaryPoints.push(`🔍 ${indexData.missingIndexes.length} missing index(es) detected`);
    if (!vacuumData.unavailable && vacuumData.tablesNeedingVacuum?.length)
        summaryPoints.push(`🧹 ${vacuumData.tablesNeedingVacuum.length} table(s) need VACUUM`);
    if (!connectionData.unavailable && connectionData.utilizationPct > 70)
        summaryPoints.push(`🔌 Connection utilization at ${connectionData.utilizationPct}% — consider pgBouncer`);
    if (!resourceData.unavailable && resourceData.system?.disk?.usedPercent > 80)
        summaryPoints.push(`💾 Disk usage at ${resourceData.system.disk.usedPercent}% — review storage`);

    return {
        environment,
        indexes: indexData,
        vacuum: vacuumData,
        connections: connectionData,
        resources: resourceData,
        summary: summaryPoints.length > 0 ? summaryPoints : ['✅ No critical issues detected'],
        generatedAt: new Date().toISOString(),
    };
};

/**
 * Runs query analysis on a single SQL statement.
 * @param {string} sql
 * @param {string} environment
 */
export const runQueryAnalysis = async (sql, environment = 'dev') => {
    return analyzeQuery(sql, environment);
};

export default { runPerformanceAudit, runQueryAnalysis };
