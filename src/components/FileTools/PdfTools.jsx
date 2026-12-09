import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { save } from '@tauri-apps/plugin-dialog';
import {
  FileText, X, ArrowRight, Merge, Scissors, Type, Hash,
  Loader2, Bot, BookOpen, Copy, Check, Pencil
} from 'lucide-react';
import DropZone from '../ui/DropZone';
import { useAppStore, useAIStore } from '../../store';

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

const ACTIONS = [
  { id: 'merge',     icon: Merge,    labelKey: 'mergePdf',     multi: true  },
  { id: 'split',     icon: Scissors, labelKey: 'splitPdf',     multi: false },
  { id: 'extract',   icon: Type,     labelKey: 'extractText',  multi: false },
  { id: 'summarize', icon: BookOpen, labelKey: 'summarizePdf', multi: false },
  { id: 'info',      icon: Hash,     labelKey: 'pageCount',    multi: false },
];

export default function PdfTools() {
  const { t, addToast, setRightPanelOpen, setRightPanelTab } = useAppStore();
  const { setPdfContext } = useAIStore();
  const [files, setFiles] = useState([]);
  const [action, setAction] = useState('merge');
  const [loading, setLoading] = useState(false);
  const [extractedText, setExtractedText] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState('');
  const [pageRange, setPageRange] = useState('1-2');
  const [copied, setCopied] = useState(false);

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

  const handleCopy = () => {
    const text = isEditing ? editedText : extractedText;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendToAI = () => {
    const text = isEditing ? editedText : extractedText;
    if (!text) return;
    setPdfContext({ fileName: files[0]?.name || 'PDF', text });
    setRightPanelOpen(true);
    setRightPanelTab('ai');
    addToast(t('pdfContextActive'), 'success');
  };

  const handleProcess = async () => {
    if (files.length === 0) { addToast(t('noFilesSelected'), 'error'); return; }
    if (action === 'merge' && files.length < 2) {
      addToast('Please add at least 2 PDFs to merge', 'error'); return;
    }

    setLoading(true);
    setExtractedText('');
    setEditedText('');
    setIsEditing(false);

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
        setEditedText(text);
        addToast('Text extracted successfully', 'success');

      } else if (action === 'summarize') {
        // Extract text first, then send to AI
        const text = await invoke('extract_pdf_text', { path: files[0].path });
        setExtractedText(text);
        setEditedText(text);
        setPdfContext({ fileName: files[0]?.name || 'PDF', text });
        setRightPanelOpen(true);
        setRightPanelTab('ai');
        // Trigger auto-summarize via AI
        const { useAIStore: aiStore } = await import('../../store');
        const aiState = aiStore.getState();
        if (aiState.status === 'online') {
          const { addMessage, setLoading: setAILoading } = aiState;
          const content = `Please summarize the following PDF document titled "${files[0].name}":\n\n---\n${text}\n---`;
          addMessage({ role: 'user', content });
          setAILoading(true);
          try {
            const reply = await invoke('send_ai_message', {
              messages: [
                { role: 'system', content: 'You are a helpful assistant. Summarize the provided PDF content clearly and concisely. Use bullet points for key findings.' },
                { role: 'user', content },
              ],
              model: aiState.selectedModel || 'local-model',
            });
            addMessage({ role: 'assistant', content: reply });
          } catch (e) {
            addMessage({ role: 'assistant', content: `⚠️ Error: ${e}` });
          } finally {
            setAILoading(false);
          }
        } else {
          addToast(t('pdfContextActive'), 'success');
        }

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

  const showTextOutput = extractedText && (action === 'extract' || action === 'summarize');

  return (
    <div style={{ maxWidth: 680 }}>
      {/* Action Selector */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, marginBottom: 12 }}>
        {ACTIONS.map(({ id, icon: Icon, labelKey }) => (
          <button
            key={id}
            id={`pdf-action-${id}`}
            onClick={() => { setAction(id); setExtractedText(''); setEditedText(''); setIsEditing(false); }}
            style={{
              padding: '12px 6px',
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
            <Icon size={15} />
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
              onClick={() => { setFiles([]); setExtractedText(''); setEditedText(''); setIsEditing(false); }}
            >
              {t('removeAll')}
            </button>
          </div>
        </div>
      )}

      {/* Extracted / Summarize Text Output */}
      {showTextOutput && (
        <div className="mt-4">
          {/* Output Header */}
          <div className="flex items-center justify-between mb-2" style={{ flexWrap: 'wrap', gap: 6 }}>
            <h4 style={{ margin: 0, fontSize: 13, color: 'var(--text-primary)' }}>
              {t('output')}
              {isEditing && (
                <span style={{
                  marginLeft: 8, fontSize: 10, background: 'rgba(245,158,11,0.15)',
                  color: '#f59e0b', padding: '2px 8px', borderRadius: 20, fontWeight: 600,
                }}>EDITING</span>
              )}
            </h4>
            <div className="flex gap-2">
              {/* Edit / View Toggle */}
              <button
                className={`btn btn-sm ${isEditing ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setIsEditing(v => !v)}
                title={t('editPdfText')}
              >
                <Pencil size={11} />
                {isEditing ? 'View' : 'Edit'}
              </button>

              {/* Copy */}
              <button
                className="btn btn-ghost btn-sm"
                onClick={handleCopy}
              >
                {copied ? <Check size={11} style={{ color: '#22c55e' }} /> : <Copy size={11} />}
                {copied ? 'Copied!' : 'Copy'}
              </button>

              {/* Send to AI */}
              <button
                className="btn btn-secondary btn-sm"
                onClick={handleSendToAI}
                title="Send PDF content to AI Chat as context"
              >
                <Bot size={11} />
                {t('analyzePdf')}
              </button>
            </div>
          </div>

          {/* Text area — read-only or editable */}
          <textarea
            className="input font-mono"
            value={isEditing ? editedText : extractedText}
            readOnly={!isEditing}
            onChange={isEditing ? (e) => setEditedText(e.target.value) : undefined}
            rows={14}
            style={{
              fontSize: 12,
              color: 'var(--text-secondary)',
              resize: 'vertical',
              background: isEditing ? 'var(--bg-base)' : 'var(--bg-panel)',
              border: isEditing ? '1px solid var(--accent-1)' : '1px solid var(--border)',
              transition: 'border-color 0.2s',
            }}
          />

          {isEditing && (
            <div className="flex gap-2 mt-2">
              <button
                className="btn btn-primary btn-sm"
                onClick={() => { setExtractedText(editedText); setIsEditing(false); addToast('Changes saved', 'success'); }}
              >
                <Check size={12} /> Save Changes
              </button>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => { setEditedText(extractedText); setIsEditing(false); }}
              >
                Discard
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
