import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { save } from '@tauri-apps/plugin-dialog';
import { Video, X, Scissors, Loader2, Minimize2, Bot, Info } from 'lucide-react';
import DropZone from '../ui/DropZone';
import { useAppStore, useAIStore } from '../../store';

const ACTIONS = [
  { id: 'trim',     icon: Scissors,  labelKey: 'trimVideo'     },
  { id: 'compress', icon: Minimize2, labelKey: 'compressVideo' },
];

function formatBytes(bytes) {
  if (!bytes) return '';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export default function VideoTools() {
  const { t, addToast, setRightPanelOpen, setRightPanelTab } = useAppStore();
  const { status: aiStatus, addMessage, setLoading: setAILoading, selectedModel } = useAIStore();
  const { ffmpegPath, setFfmpegPath } = useAppStore();
  const [file, setFile] = useState(null);
  const [action, setAction] = useState('trim');
  const [trimOpts, setTrimOpts] = useState({ start: 0, end: 60 });
  const [crf, setCrf] = useState(28);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setLocalAiLoading] = useState(false);

  const handleFiles = (f) => setFile(f[0]);

  const handleProcess = async () => {
    if (!file) { addToast(t('noFilesSelected'), 'error'); return; }
    setLoading(true);
    try {
      const base = file.name.replace(/\.[^.]+$/, '');
      const ext = file.name.split('.').pop();

      if (action === 'trim') {
        const outputPath = await save({
          defaultPath: `${base}_trimmed.${ext}`,
          filters: [{ name: 'Video', extensions: ['mp4', 'mkv', 'avi', 'mov'] }],
        });
        if (!outputPath) return;
        const result = await invoke('trim_video', {
          inputPath: file.path,
          outputPath,
          startSeconds: parseFloat(trimOpts.start),
          endSeconds: parseFloat(trimOpts.end),
          ffmpegPath: ffmpegPath || null,
        });
        if (result.success) addToast(`✓ ${result.message}`, 'success');
        else addToast(result.message, 'error');
      } else {
        const outputPath = await save({
          defaultPath: `${base}_compressed.mp4`,
          filters: [{ name: 'Video', extensions: ['mp4'] }],
        });
        if (!outputPath) return;
        const result = await invoke('compress_video', {
          inputPath: file.path,
          outputPath,
          crf,
          ffmpegPath: ffmpegPath || null,
        });
        if (result.success) addToast(`✓ ${result.message}`, 'success');
        else addToast(result.message, 'error');
      }
    } catch (err) {
      addToast(`Error: ${err}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAiInfo = async () => {
    if (!file) { addToast(t('noFilesSelected'), 'error'); return; }
    if (aiStatus !== 'online') {
      addToast('LM Studio is not connected. Start the server at localhost:1234', 'error');
      return;
    }

    setLocalAiLoading(true);
    setRightPanelOpen(true);
    setRightPanelTab('ai');

    const sizeStr = formatBytes(file.size);
    const ext = file.name.split('.').pop().toLowerCase();
    const prompt = `I have a video file with the following details:\n- File name: "${file.name}"\n- Format: .${ext}\n- File size: ${sizeStr}\n\nBased on these details, can you:\n1. Suggest the best compression settings for this format\n2. Explain what this video format is typically used for\n3. Give tips on how to reduce file size while keeping quality\n4. Suggest any useful FFmpeg commands for processing this type of file`;

    addMessage({ role: 'user', content: prompt });
    setAILoading(true);

    try {
      const reply = await invoke('send_ai_message', {
        messages: [
          {
            role: 'system',
            content: 'You are a video processing expert. Give practical, concise advice about video formats, compression, and FFmpeg usage.',
          },
          { role: 'user', content: prompt },
        ],
        model: selectedModel || 'local-model',
      });
      addMessage({ role: 'assistant', content: reply });
    } catch (err) {
      addMessage({ role: 'assistant', content: `⚠️ Error: ${err}` });
    } finally {
      setAILoading(false);
      setLocalAiLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 640 }}>
      {/* Action Selector */}
      <div className="flex gap-2 mb-3">
        {ACTIONS.map(({ id, icon: Icon, labelKey }) => (
          <button
            key={id}
            id={`vid-action-${id}`}
            onClick={() => setAction(id)}
            style={{
              flex: 1, padding: '12px 10px',
              borderRadius: 'var(--radius-md)',
              border: `1px solid ${action === id ? 'var(--accent-1)' : 'var(--border)'}`,
              background: action === id ? 'var(--accent-soft-2)' : 'var(--bg-elevated)',
              color: action === id ? 'var(--accent-3)' : 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              fontSize: 13, fontWeight: 500,
            }}
          >
            <Icon size={16} />
            {t(labelKey)}
          </button>
        ))}
        {/* AI Info button */}
        <button
          id="vid-action-ai"
          onClick={handleAiInfo}
          disabled={!file || aiLoading}
          style={{
            flex: 1, padding: '12px 10px',
            borderRadius: 'var(--radius-md)',
            border: `1px solid ${!file ? 'var(--border)' : 'rgba(34,197,94,0.4)'}`,
            background: !file ? 'var(--bg-elevated)' : 'rgba(34,197,94,0.08)',
            color: !file ? 'var(--text-muted)' : '#22c55e',
            cursor: file ? 'pointer' : 'not-allowed',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            fontSize: 13, fontWeight: 500,
            transition: 'var(--transition)',
            opacity: !file ? 0.5 : 1,
          }}
          title="Get AI advice about this video file"
        >
          {aiLoading ? <Loader2 size={16} className="spin" /> : <Bot size={16} />}
          {t('videoAiInfo')}
        </button>
      </div>

      <DropZone
        onFiles={handleFiles}
        accept={{ 'video/*': ['.mp4', '.mkv', '.avi', '.mov', '.webm'] }}
        multiple={false}
        label={t('dropVideo')}
      />

      {file && (
        <div className="mt-3">
          <div className="file-item">
            <Video size={16} style={{ color: 'var(--accent-2)', flexShrink: 0 }} />
            <span className="file-item-name">{file.name}</span>
            {file.size && (
              <span className="file-item-size">{formatBytes(file.size)}</span>
            )}
            <button className="btn btn-ghost btn-icon-sm" onClick={() => setFile(null)}>
              <X size={13} />
            </button>
          </div>

          {/* AI Info hint */}
          <div style={{
            marginTop: 8, padding: '8px 12px',
            background: 'rgba(34,197,94,0.06)',
            border: '1px solid rgba(34,197,94,0.2)',
            borderRadius: 'var(--radius-sm)',
            fontSize: 11, color: '#22c55e',
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <Bot size={11} />
            Click <strong>AI Info</strong> to get AI-powered advice about compression &amp; this video format
          </div>

          {/* Options */}
          <div className="card mt-3">
            {action === 'trim' && (
              <div className="grid-2">
                <div>
                  <label className="text-sm text-muted">{t('startTime')}</label>
                  <input id="vid-start"
                    type="number" className="input mt-2" min="0"
                    value={trimOpts.start}
                    onChange={e => setTrimOpts(o => ({ ...o, start: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="text-sm text-muted">{t('endTime')}</label>
                  <input id="vid-end"
                    type="number" className="input mt-2" min="0"
                    value={trimOpts.end}
                    onChange={e => setTrimOpts(o => ({ ...o, end: e.target.value }))}
                  />
                </div>
              </div>
            )}
            {action === 'compress' && (
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-sm text-muted">{t('crf')}</label>
                  <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--accent-3)' }}>{crf}</span>
                </div>
                <input id="vid-crf"
                  type="range" min="18" max="51" value={crf}
                  onChange={e => setCrf(parseInt(e.target.value))}
                  style={{ marginTop: 10 }}
                />
                <div className="flex justify-between mt-1">
                  <span className="text-sm text-muted">Best Quality (18)</span>
                  <span className="text-sm text-muted">Smallest (51)</span>
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-2 mt-3">
            <button
              id="vid-process-btn"
              className="btn btn-primary"
              onClick={handleProcess}
              disabled={loading}
            >
              {loading ? <Loader2 size={14} className="spin" /> : null}
              {loading ? t('processing') : t('process')}
            </button>
            <button className="btn btn-ghost" onClick={() => setFile(null)}>{t('cancel')}</button>
          </div>

          {/* FFmpeg notice & path selector */}
          <div className="card mt-3">
            <p className="text-sm text-muted mb-2" style={{ lineHeight: 1.5 }}>
              ℹ️ Video processing requires <span style={{ color: 'var(--accent-3)', fontWeight: 600 }}>FFmpeg</span>. If it's not in your system PATH, please locate <b>ffmpeg.exe</b> on your computer.
            </p>
            <div className="flex gap-2">
              <input
                className="input text-sm"
                readOnly
                value={ffmpegPath || 'Using system PATH (default)'}
                style={{ flex: 1, cursor: 'pointer', background: 'var(--bg-base)' }}
                onClick={async () => {
                  try {
                    import('@tauri-apps/plugin-dialog').then(async ({ open }) => {
                      const p = await open({ filters: [{ name: 'Executable', extensions: ['exe'] }] });
                      if (p) setFfmpegPath(p);
                    });
                  } catch (e) { console.error(e); }
                }}
              />
              {ffmpegPath && (
                <button className="btn btn-ghost btn-sm" onClick={() => setFfmpegPath('')}>
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
