import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { open } from '@tauri-apps/plugin-dialog';
import { BarChart2, FolderOpen, Loader2, ExternalLink } from 'lucide-react';
import { useAppStore } from '../../store';

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

const EXT_COLORS = {
  mp4: '#f59e0b', mkv: '#f59e0b', avi: '#f59e0b', mov: '#f59e0b',
  pdf: '#ef4444',
  jpg: '#6366f1', jpeg: '#6366f1', png: '#6366f1', webp: '#6366f1',
  mp3: '#22c55e', wav: '#22c55e', flac: '#22c55e',
  zip: '#8b5cf6', rar: '#8b5cf6', '7z': '#8b5cf6',
  exe: '#94a3b8', msi: '#94a3b8',
};

export default function Analyzer() {
  const { t, addToast } = useAppStore();
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState(null);
  const [selectedPath, setSelectedPath] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  const pickDirectory = async () => {
    const dir = await open({ directory: true, multiple: false });
    if (dir) setSelectedPath(dir);
  };

  const scanDir = async () => {
    if (!selectedPath) { addToast('Please select a directory first', 'error'); return; }
    setScanning(true);
    try {
      const res = await invoke('scan_directory', { path: selectedPath });
      setResult(res);
    } catch (err) {
      addToast(`Scan failed: ${err}`, 'error');
    } finally {
      setScanning(false);
    }
  };

  const openInExplorer = async (path) => {
    try { await invoke('open_in_explorer', { path }); }
    catch (err) { addToast(`Failed: ${err}`, 'error'); }
  };

  // Sort extension stats for chart
  const extEntries = result
    ? Object.entries(result.extension_stats)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
    : [];

  const maxExt = extEntries[0]?.[1] || 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <div className="page-header">
        <div className="page-header-title">
          <div style={{
            width: 28, height: 28, borderRadius: 8,
            background: 'linear-gradient(135deg, #f59e0b, #ef4444)',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <BarChart2 size={14} color="white" />
          </div>
          {t('analyzer')}
        </div>
      </div>

      <div className="page-body" style={{ overflowY: 'auto' }}>
        {/* Scan Controls */}
        <div className="card mb-4">
          <div className="flex items-center gap-2">
            <div
              id="dir-display"
              onClick={pickDirectory}
              style={{
                flex: 1, padding: '8px 12px',
                background: 'var(--bg-base)', borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border)',
                fontSize: 13, color: selectedPath ? 'var(--text-primary)' : 'var(--text-muted)',
                cursor: 'pointer', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}
            >
              {selectedPath || 'Click to select a directory...'}
            </div>
            <button
              id="pick-dir-btn"
              className="btn btn-secondary btn-icon"
              onClick={pickDirectory}
              title="Browse"
            >
              <FolderOpen size={15} />
            </button>
            <button
              id="scan-btn"
              className="btn btn-primary"
              onClick={scanDir}
              disabled={scanning || !selectedPath}
            >
              {scanning ? <Loader2 size={14} className="spin" /> : <BarChart2 size={14} />}
              {scanning ? t('scanning') : t('scanDirectory')}
            </button>
          </div>
        </div>

        {result && (
          <>
            {/* Stats Grid */}
            <div className="grid-4 mb-4">
              <div className="stat-card">
                <div className="stat-card-label">{t('totalSize')}</div>
                <div className="stat-card-value">{formatBytes(result.total_size)}</div>
              </div>
              <div className="stat-card">
                <div className="stat-card-label">{t('files')}</div>
                <div className="stat-card-value">{result.file_count.toLocaleString()}</div>
              </div>
              <div className="stat-card">
                <div className="stat-card-label">{t('folders')}</div>
                <div className="stat-card-value">{result.dir_count.toLocaleString()}</div>
              </div>
              <div className="stat-card">
                <div className="stat-card-label">{t('duplicates')}</div>
                <div className="stat-card-value">{result.duplicates.length}</div>
                <div className="stat-card-sub">possible groups</div>
              </div>
            </div>

            {/* Tabs */}
            <div className="tabs">
              {['overview', 'largest', 'duplicates'].map(tab => (
                <button
                  key={tab}
                  id={`analyzer-tab-${tab}`}
                  className={`tab-btn ${activeTab === tab ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab === 'overview' ? t('byType') :
                   tab === 'largest' ? t('largestFiles') :
                   t('duplicates')}
                </button>
              ))}
            </div>

            {/* Overview – Extension Chart */}
            {activeTab === 'overview' && (
              <div className="card">
                {extEntries.map(([ext, size]) => (
                  <div key={ext} style={{ marginBottom: 12 }}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="file-item-ext" style={{
                          background: (EXT_COLORS[ext] || 'var(--accent-1)') + '22',
                          color: EXT_COLORS[ext] || 'var(--accent-3)',
                        }}>
                          .{ext}
                        </span>
                        <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          {formatBytes(size)}
                        </span>
                      </div>
                      <span className="text-sm text-muted">
                        {((size / result.total_size) * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="progress-bar">
                      <div
                        className="progress-bar-fill"
                        style={{
                          width: `${(size / maxExt) * 100}%`,
                          background: EXT_COLORS[ext] || 'var(--accent-grad)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Largest Files */}
            {activeTab === 'largest' && (
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                {result.largest_files.map((file, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3"
                    style={{
                      padding: '10px 16px',
                      borderBottom: i < result.largest_files.length - 1 ? '1px solid var(--border)' : 'none',
                    }}
                  >
                    <span style={{ width: 20, color: 'var(--text-muted)', fontSize: 12, textAlign: 'right' }}>
                      {i + 1}
                    </span>
                    <span className="file-item-ext" style={{
                      background: (EXT_COLORS[file.extension] || 'var(--accent-1)') + '22',
                      color: EXT_COLORS[file.extension] || 'var(--accent-3)',
                    }}>
                      .{file.extension || '?'}
                    </span>
                    <span className="truncate" style={{ flex: 1, fontSize: 13 }}>{file.name}</span>
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)', flexShrink: 0 }}>
                      {formatBytes(file.size)}
                    </span>
                    <button
                      className="btn btn-ghost btn-icon-sm"
                      onClick={() => openInExplorer(file.path)}
                      title={t('openInExplorer')}
                    >
                      <ExternalLink size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Duplicates */}
            {activeTab === 'duplicates' && (
              <div>
                {result.duplicates.length === 0 ? (
                  <div className="card" style={{ textAlign: 'center', padding: 32 }}>
                    <p className="text-muted">No possible duplicates found</p>
                  </div>
                ) : (
                  result.duplicates.slice(0, 20).map((group, gi) => (
                    <div key={gi} className="card mb-3">
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600 }}>
                        GROUP {gi + 1} — {group.length} files
                      </div>
                      {group.map((path, pi) => (
                        <div key={pi} className="flex items-center gap-2" style={{ marginBottom: 4 }}>
                          <span style={{ flex: 1, fontSize: 12, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {path}
                          </span>
                          <button className="btn btn-ghost btn-icon-sm" onClick={() => openInExplorer(path)}>
                            <ExternalLink size={11} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
