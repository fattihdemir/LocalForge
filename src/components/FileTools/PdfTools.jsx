import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { save } from '@tauri-apps/plugin-dialog';
import { FileText, X, ArrowRight, Merge, Scissors, Type, Hash, Loader2 } from 'lucide-react';
import DropZone from '../ui/DropZone';
import { useAppStore } from '../../store';

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

const ACTIONS = [
  { id: 'merge',   icon: Merge,   labelKey: 'mergePdf',   multi: true  },
  { id: 'split',   icon: Scissors,labelKey: 'splitPdf',   multi: false },
  { id: 'extract', icon: Type,    labelKey: 'extractText',multi: false },
  { id: 'info',    icon: Hash,    labelKey: 'pageCount',  multi: false },
];

export default function PdfTools() {
  const { t, addToast } = useAppStore();
  const [files, setFiles] = useState([]);
  const [action, setAction] = useState('merge');
  const [loading, setLoading] = useState(false);
  const [extractedText, setExtractedText] = useState('');
  const [pageRange, setPageRange] = useState('1-2');

  const handleFiles = (accepted) => {
    const newFiles = accepted.filter(f => f.name.toLowerCase().endsWith('.pdf'));
    if (action === 'merge') {
      setFiles(prev => {
        const existing = new Set(prev.map(f => f.path));
        return [...prev, ...newFiles.filter(f => !existing.has(f.path))];
      });
    } else {
      if (newFiles[0]) setFiles([newFiles[0]]);
    }
  };

  const removeFile = (idx) => setFiles(f => f.filter((_, i) => i !== idx));

  const handleProcess = async () => {
    if (files.length === 0) { addToast(t('noFilesSelected'), 'error'); return; }
    if (action === 'merge' && files.length < 2) {
      addToast('Please add at least 2 PDFs to merge', 'error'); return;
    }

    setLoading(true);
    setExtractedText('');
    try {
      if (action === 'merge') {
        const outputPath = await save({
          defaultPath: 'merged.pdf',
          filters: [{ name: 'PDF', extensions: ['pdf'] }],
        });
        if (!outputPath) return;
        const result = await invoke('merge_pdfs', {
          inputPaths: files.map(f => f.path),
          outputPath,
        });
        addToast(result.success ? `✓ ${result.message}` : result.message,
                 result.success ? 'success' : 'error');

      } else if (action === 'split') {
        const outputPath = await save({
          defaultPath: 'split_output.pdf',
          filters: [{ name: 'PDF', extensions: ['pdf'] }],
        });
        if (!outputPath) return;
        const result = await invoke('split_pdf', {
          path: files[0].path,
          outputPath,
          range: pageRange,
        });
        addToast(result.success ? `✓ ${result.message}` : result.message,
                 result.success ? 'success' : 'error');

      } else if (action === 'extract') {
        const text = await invoke('extract_pdf_text', { path: files[0].path });
        setExtractedText(text);
        addToast('Text extracted successfully', 'success');

      } else if (action === 'info') {
        const count = await invoke('get_pdf_page_count', { path: files[0].path });
        addToast(`📄 "${files[0].name}" has ${count} page(s)`, 'info');
      }
    } catch (err) {
      addToast(`Error: ${err}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 640 }}>
      {/* Action Selector */}
      <div className="grid-4 mb-3">
        {ACTIONS.map(({ id, icon: Icon, labelKey }) => (
          <button
            key={id}
            id={`pdf-action-${id}`}
            onClick={() => { setAction(id); setExtractedText(''); }}
            style={{
              padding: '12px 8px',
              borderRadius: 'var(--radius-md)',
              border: `1px solid ${action === id ? 'var(--accent-1)' : 'var(--border)'}`,
              background: action === id ? 'rgba(99,102,241,0.12)' : 'var(--bg-elevated)',
              color: action === id ? 'var(--accent-3)' : 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
              fontSize: 11, fontWeight: 500,
              transition: 'var(--transition)',
            }}
          >
            <Icon size={16} />
            {t(labelKey)}
          </button>
        ))}
      </div>

      {/* Drop Zone */}
      <DropZone
        onFiles={handleFiles}
        accept={{ 'application/pdf': ['.pdf'] }}
        multiple={action === 'merge'}
        label={t('dropPdf')}
      />

      {/* File List */}
      {files.length > 0 && (
        <div className="mt-3">
          {files.map((file, i) => (
            <div key={i} className="file-item">
              <FileText size={16} style={{ color: 'var(--danger)', flexShrink: 0 }} />
              <span className="file-item-name">{file.name}</span>
              <span className="file-item-size">{formatBytes(file.size)}</span>
              <button className="btn btn-ghost btn-icon-sm" onClick={() => removeFile(i)}>
                <X size={13} />
              </button>
            </div>
          ))}

          {/* Split page range input */}
          {action === 'split' && (
            <div className="card mt-3">
              <label className="text-sm text-muted">
                Page Range <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>(e.g. 1, 3-5, 8)</span>
              </label>
              <input
                id="pdf-split-range"
                className="input mt-2"
                value={pageRange}
                onChange={e => setPageRange(e.target.value)}
                placeholder="1-2"
              />
            </div>
          )}

          <div className="flex gap-2 mt-3">
            <button
              id="pdf-process-btn"
              className="btn btn-primary"
              onClick={handleProcess}
              disabled={loading}
            >
              {loading ? <Loader2 size={14} className="spin" /> : <ArrowRight size={14} />}
              {loading ? t('processing') : t('process')}
            </button>
            <button
              className="btn btn-ghost"
              onClick={() => { setFiles([]); setExtractedText(''); }}
            >
              {t('removeAll')}
            </button>
          </div>
        </div>
      )}

      {/* Extracted Text Output */}
      {extractedText && (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <h4>{t('output')}</h4>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => navigator.clipboard.writeText(extractedText)}
            >
              Copy
            </button>
          </div>
          <textarea
            className="input font-mono"
            value={extractedText}
            readOnly
            rows={12}
            style={{ fontSize: 12, color: 'var(--text-secondary)' }}
          />
        </div>
      )}
    </div>
  );
}
