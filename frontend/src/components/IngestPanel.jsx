import React, { useState, useEffect, useCallback } from 'react';
import { Upload, RefreshCw, X, FolderOpen, FileText, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { ingestFile, ingestDirectory, getIngestStatus } from '../services/api';

const SOURCE_COLORS = {
    terraform: '#60a5fa',
    postgres_logs: '#34d399',
    prometheus: '#fb923c',
    pgbackrest: '#c084fc',
    runbook: '#94a3b8',
    general: '#64748b',
};

/**
 * IngestPanel — side panel for managing RAG data source ingestion.
 *
 * @param {{ onClose: function }} props
 */
const IngestPanel = ({ onClose }) => {
    const [status, setStatus] = useState(null);
    const [isIngesting, setIsIngesting] = useState(false);
    const [ingestResult, setIngestResult] = useState(null);
    const [ingestError, setIngestError] = useState(null);
    const [dirPath, setDirPath] = useState('./data');

    const fetchStatus = useCallback(async () => {
        try {
            const data = await getIngestStatus();
            setStatus(data);
        } catch {
            setStatus(null);
        }
    }, []);

    useEffect(() => {
        fetchStatus();
    }, [fetchStatus]);

    const handleFileUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsIngesting(true);
        setIngestResult(null);
        setIngestError(null);

        try {
            const result = await ingestFile(file);
            setIngestResult(result);
            await fetchStatus();
        } catch (err) {
            setIngestError(err.message);
        } finally {
            setIsIngesting(false);
            e.target.value = '';
        }
    };

    const handleDirIngest = async () => {
        if (!dirPath.trim()) return;

        setIsIngesting(true);
        setIngestResult(null);
        setIngestError(null);

        try {
            const result = await ingestDirectory(dirPath.trim());
            setIngestResult(result);
            await fetchStatus();
        } catch (err) {
            setIngestError(err.message);
        } finally {
            setIsIngesting(false);
        }
    };

    return (
        <div className="ingest-panel">
            <div className="ingest-header">
                <h2 className="ingest-title">
                    <FolderOpen size={18} />
                    Knowledge Base
                </h2>
                <button className="ingest-close" onClick={onClose} aria-label="Close panel">
                    <X size={18} />
                </button>
            </div>

            {/* Collection Status */}
            <div className="ingest-status-card">
                <div className="ingest-status-row">
                    <span className="ingest-status-label">Collection</span>
                    <span className="ingest-status-value">{status?.collection || 'pgops_knowledge'}</span>
                </div>
                <div className="ingest-status-row">
                    <span className="ingest-status-label">Documents</span>
                    <span className="ingest-status-value doc-count">
                        {status?.documentCount ?? '—'}
                    </span>
                </div>
                <div className="ingest-status-row">
                    <span className="ingest-status-label">Status</span>
                    <span className={`status-pill ${status?.status === 'active' ? 'pill-active' : 'pill-empty'}`}>
                        {status?.status || 'disconnected'}
                    </span>
                </div>
                <button className="refresh-btn" onClick={fetchStatus}>
                    <RefreshCw size={12} /> Refresh
                </button>
            </div>

            {/* Source Type Legend */}
            <div className="source-legend">
                <p className="legend-title">Source Types</p>
                {Object.entries(SOURCE_COLORS).map(([source, color]) => (
                    <div key={source} className="legend-item">
                        <span className="legend-dot" style={{ background: color }} />
                        <span className="legend-label">{source}</span>
                    </div>
                ))}
            </div>

            {/* File Upload */}
            <div className="ingest-section">
                <p className="ingest-section-title">Upload File</p>
                <label className="upload-label" htmlFor="file-upload-input">
                    <Upload size={16} />
                    <span>Choose file to ingest</span>
                    <input
                        id="file-upload-input"
                        type="file"
                        accept=".pdf,.md,.txt,.log,.tf,.tfvars,.json,.sql"
                        onChange={handleFileUpload}
                        disabled={isIngesting}
                        hidden
                    />
                </label>
                <p className="upload-hint">Supports: PDF, MD, TXT, LOG, TF, JSON, SQL</p>
            </div>

            {/* Directory Ingest */}
            <div className="ingest-section">
                <p className="ingest-section-title">Ingest Directory</p>
                <div className="dir-input-row">
                    <input
                        type="text"
                        className="dir-input"
                        value={dirPath}
                        onChange={(e) => setDirPath(e.target.value)}
                        placeholder="./data"
                        disabled={isIngesting}
                    />
                    <button
                        className="ingest-btn"
                        onClick={handleDirIngest}
                        disabled={isIngesting || !dirPath.trim()}
                        id="ingest-dir-btn"
                    >
                        {isIngesting ? <Loader2 size={14} className="spin" /> : <FileText size={14} />}
                        {isIngesting ? 'Ingesting...' : 'Ingest'}
                    </button>
                </div>
            </div>

            {/* Result feedback */}
            {ingestResult && (
                <div className="ingest-result success">
                    <CheckCircle size={14} />
                    <div>
                        <p className="result-title">Ingestion Complete</p>
                        <p className="result-detail">
                            Added {ingestResult.documentsAdded ?? ingestResult.totalDocumentsAdded} chunks
                            {ingestResult.files?.length ? ` from ${ingestResult.files.length} file(s)` : ''}
                        </p>
                    </div>
                </div>
            )}

            {ingestError && (
                <div className="ingest-result error">
                    <AlertCircle size={14} />
                    <div>
                        <p className="result-title">Ingestion Failed</p>
                        <p className="result-detail">{ingestError}</p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default IngestPanel;
