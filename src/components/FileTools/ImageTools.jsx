import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { save } from '@tauri-apps/plugin-dialog';
import { Image, X, ArrowRight, Loader2 } from 'lucide-react';
import DropZone from '../ui/DropZone';
import { useAppStore } from '../../store';

function formatBytes(bytes) {
  if (!bytes) return '';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

const FORMATS = ['png', 'jpg', 'webp', 'bmp'];

export default function ImageTools() {
  const { t, addToast } = useAppStore();
  const [file, setFile] = useState(null);
  const [options, setOptions] = useState({ width: '', height: '', format: 'png' });
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);

  const handleFiles = (accepted) => {
    const f = accepted[0];
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleProcess = async () => {
    if (!file) { addToast(t('noFilesSelected'), 'error'); return; }
    setLoading(true);
    try {
      const ext = options.format || 'png';
      const base = file.name.replace(/\.[^.]+$/, '');
      const outputPath = await save({
        defaultPath: `${base}_output.${ext}`,
        filters: [{ name: 'Image', extensions: [ext] }],
      });
      if (!outputPath) return;

      const result = await invoke('process_image', {
        options: {
          input_path: file.path,
          output_path: outputPath,
          width: options.width ? parseInt(options.width) : null,
          height: options.height ? parseInt(options.height) : null,
          quality: null,
          format: options.format,
        },
      });
      if (result.success) addToast(`✓ ${result.message}`, 'success');
      else addToast(result.message, 'error');
    } catch (err) {
      addToast(`Error: ${err}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 640 }}>
      <DropZone
        onFiles={handleFiles}
        accept={{ 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] }}
        multiple={false}
        label={t('dropImage')}
      />

      {file && (
        <div className="mt-3">
          <div className="file-item">
            <Image size={16} style={{ color: 'var(--accent-3)', flexShrink: 0 }} />
            <span className="file-item-name">{file.name}</span>
            <span className="file-item-size">{formatBytes(file.size)}</span>
            <button className="btn btn-ghost btn-icon-sm" onClick={() => { setFile(null); setPreview(null); }}>
              <X size={13} />
            </button>
          </div>

          {/* Preview */}
          {preview && (
            <div className="mt-3" style={{
              background: 'var(--bg-elevated)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border)',
              overflow: 'hidden',
              maxHeight: 200,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <img src={preview} alt="Preview" style={{ maxHeight: 200, maxWidth: '100%', objectFit: 'contain' }} />
            </div>
          )}

          {/* Options */}
          <div className="mt-3 card" style={{ padding: 16 }}>
            <h4 className="mb-3">Options</h4>
            <div className="grid-2">
              <div>
                <label className="text-sm text-muted">{t('width')} (px)</label>
                <input
                  id="img-width"
                  type="number"
                  className="input mt-2"
                  placeholder="auto"
                  value={options.width}
                  onChange={e => setOptions(o => ({ ...o, width: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-sm text-muted">{t('height')} (px)</label>
                <input
                  id="img-height"
                  type="number"
                  className="input mt-2"
                  placeholder="auto"
                  value={options.height}
                  onChange={e => setOptions(o => ({ ...o, height: e.target.value }))}
                />
              </div>
            </div>
            <div className="mt-3">
              <label className="text-sm text-muted">{t('format')}</label>
              <div className="flex gap-2 mt-2">
                {FORMATS.map(fmt => (
                  <button
                    key={fmt}
                    id={`img-fmt-${fmt}`}
                    onClick={() => setOptions(o => ({ ...o, format: fmt }))}
                    style={{
                      padding: '5px 12px',
                      borderRadius: 'var(--radius-sm)',
                      border: `1px solid ${options.format === fmt ? 'var(--accent-1)' : 'var(--border)'}`,
                      background: options.format === fmt ? 'rgba(99,102,241,0.15)' : 'var(--bg-elevated)',
                      color: options.format === fmt ? 'var(--accent-3)' : 'var(--text-secondary)',
                      cursor: 'pointer', fontSize: 12, fontWeight: 600,
                    }}
                  >
                    {fmt.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex gap-2 mt-3">
            <button
              id="img-process-btn"
              className="btn btn-primary"
              onClick={handleProcess}
              disabled={loading}
            >
              {loading ? <Loader2 size={14} className="spin" /> : <ArrowRight size={14} />}
              {loading ? t('processing') : t('process')}
            </button>
            <button className="btn btn-ghost" onClick={() => { setFile(null); setPreview(null); }}>
              {t('cancel')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
