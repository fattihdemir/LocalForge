import { useState, useEffect, useRef, useCallback } from 'react';
import QRCode from 'qrcode';
import {
  QrCode, Download, Copy, Check, Link, Type, Phone,
  Mail, Wifi, Palette, ChevronDown, Loader2
} from 'lucide-react';
import { useAppStore } from '../../store';

const MODES = [
  { id: 'url',   icon: Link,  labelKey: 'qrModeUrl'   },
  { id: 'text',  icon: Type,  labelKey: 'qrModeText'  },
  { id: 'phone', icon: Phone, labelKey: 'qrModePhone' },
  { id: 'email', icon: Mail,  labelKey: 'qrModeEmail' },
  { id: 'wifi',  icon: Wifi,  labelKey: 'qrModeWifi'  },
];

const ERROR_LEVELS = ['L', 'M', 'Q', 'H'];

function buildQrContent(mode, fields) {
  switch (mode) {
    case 'url':
      return fields.text || '';
    case 'text':
      return fields.text || '';
    case 'phone':
      return fields.text ? `tel:${fields.text}` : '';
    case 'email':
      return fields.text ? `mailto:${fields.text}` : '';
    case 'wifi': {
      const enc = fields.encryption || 'WPA';
      const ssid = fields.ssid || '';
      const pass = fields.password || '';
      return ssid ? `WIFI:T:${enc};S:${ssid};P:${pass};;` : '';
    }
    default:
      return '';
  }
}

export default function QrGenerator() {
  const { t, addToast } = useAppStore();

  const [mode, setMode] = useState('url');
  const [fields, setFields] = useState({ text: '', ssid: '', password: '', encryption: 'WPA' });
  const [size, setSize] = useState(300);
  const [errorLevel, setErrorLevel] = useState('M');
  const [fgColor, setFgColor] = useState('#ffffff');
  const [bgColor, setBgColor] = useState('#1a1a2e');
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');

  const canvasRef = useRef(null);
  const debounceRef = useRef(null);

  const content = buildQrContent(mode, fields);

  const generateQR = useCallback(async () => {
    if (!content) { setQrDataUrl(''); return; }
    setGenerating(true);
    try {
      const dataUrl = await QRCode.toDataURL(content, {
        width: size,
        errorCorrectionLevel: errorLevel,
        color: { dark: fgColor, light: bgColor },
        margin: 2,
      });
      setQrDataUrl(dataUrl);
    } catch (err) {
      addToast('QR generation failed: ' + err, 'error');
    } finally {
      setGenerating(false);
    }
  }, [content, size, errorLevel, fgColor, bgColor]);

  // Debounced auto-generate
  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(generateQR, 300);
    return () => clearTimeout(debounceRef.current);
  }, [generateQR]);

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    const name = (fields.text || fields.ssid || 'qrcode').replace(/[^a-z0-9]/gi, '_').substring(0, 30);
    a.download = `${name}_qr.png`;
    a.click();
    addToast(t('qrDownloaded'), 'success');
  };

  const handleCopy = async () => {
    if (!qrDataUrl) return;
    try {
      const res = await fetch(qrDataUrl);
      const blob = await res.blob();
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      addToast(t('qrCopied'), 'success');
    } catch {
      // Fallback: copy data URL text
      navigator.clipboard.writeText(qrDataUrl);
      addToast('Copied (data URL)', 'info');
    }
  };

  const setField = (key, val) => setFields(f => ({ ...f, [key]: val }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <div className="page-header">
        <div className="page-header-title">
          <div style={{
            width: 28, height: 28, borderRadius: 8,
            background: 'linear-gradient(135deg, #8b5cf6, #06b6d4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <QrCode size={14} color="white" />
          </div>
          {t('qrGenerator')}
        </div>
      </div>

      <div className="page-body" style={{ overflowY: 'auto' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0,1fr) 320px',
          gap: 20,
          alignItems: 'start',
        }}>

          {/* ── Left Column: Controls ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Mode Selector */}
            <div className="card" style={{ padding: '12px 16px' }}>
              <div className="text-sm text-muted mb-2" style={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: 10 }}>
                {t('qrMode')}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {MODES.map(({ id, icon: Icon, labelKey }) => (
                  <button
                    key={id}
                    id={`qr-mode-${id}`}
                    onClick={() => { setMode(id); setFields({ text: '', ssid: '', password: '', encryption: 'WPA' }); }}
                    style={{
                      padding: '7px 14px',
                      borderRadius: 20,
                      border: `1px solid ${mode === id ? 'var(--accent-1)' : 'var(--border)'}`,
                      background: mode === id ? 'rgba(99,102,241,0.15)' : 'var(--bg-base)',
                      color: mode === id ? 'var(--accent-3)' : 'var(--text-secondary)',
                      cursor: 'pointer',
                      display: 'flex', alignItems: 'center', gap: 6,
                      fontSize: 12, fontWeight: 500,
                      transition: 'all 0.15s',
                    }}
                  >
                    <Icon size={13} />
                    {t(labelKey)}
                  </button>
                ))}
              </div>
            </div>

            {/* Content Fields */}
            <div className="card">
              <label className="text-sm text-muted" style={{ fontWeight: 600 }}>
                {t('qrText')}
              </label>

              {mode !== 'wifi' ? (
                <textarea
                  id="qr-content-input"
                  className="input mt-2"
                  value={fields.text}
                  onChange={e => setField('text', e.target.value)}
                  placeholder={
                    mode === 'url'   ? 'https://example.com' :
                    mode === 'phone' ? '+90 555 123 4567' :
                    mode === 'email' ? 'hello@example.com' :
                                       t('qrTextPlaceholder')
                  }
                  rows={3}
                  style={{ fontSize: 13, resize: 'none' }}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
                  <div>
                    <label className="text-sm text-muted">{t('qrSsid')}</label>
                    <input
                      id="qr-ssid"
                      className="input mt-1"
                      value={fields.ssid}
                      onChange={e => setField('ssid', e.target.value)}
                      placeholder="MyHomeNetwork"
                      style={{ fontSize: 13 }}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-muted">{t('qrPassword')}</label>
                    <input
                      id="qr-password"
                      className="input mt-1"
                      type="password"
                      value={fields.password}
                      onChange={e => setField('password', e.target.value)}
                      placeholder="••••••••"
                      style={{ fontSize: 13 }}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-muted">{t('qrWifiEncryption')}</label>
                    <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                      {['WPA', 'WEP', 'nopass'].map(enc => (
                        <button
                          key={enc}
                          onClick={() => setField('encryption', enc)}
                          style={{
                            padding: '5px 12px', borderRadius: 16,
                            border: `1px solid ${fields.encryption === enc ? 'var(--accent-1)' : 'var(--border)'}`,
                            background: fields.encryption === enc ? 'rgba(99,102,241,0.12)' : 'var(--bg-base)',
                            color: fields.encryption === enc ? 'var(--accent-3)' : 'var(--text-secondary)',
                            fontSize: 12, cursor: 'pointer',
                          }}
                        >
                          {enc}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Settings */}
            <div className="card">
              <div className="text-sm text-muted mb-3" style={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: 10 }}>
                Settings
              </div>

              {/* Size */}
              <div style={{ marginBottom: 16 }}>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-sm text-muted">{t('qrSize')}</label>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-3)' }}>{size}px</span>
                </div>
                <input
                  id="qr-size-range"
                  type="range" min="128" max="512" step="32"
                  value={size}
                  onChange={e => setSize(parseInt(e.target.value))}
                />
                <div className="flex justify-between mt-1">
                  <span className="text-sm text-muted">128px</span>
                  <span className="text-sm text-muted">512px</span>
                </div>
              </div>

              {/* Error Level */}
              <div style={{ marginBottom: 16 }}>
                <label className="text-sm text-muted mb-2" style={{ display: 'block' }}>{t('qrErrorLevel')}</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  {ERROR_LEVELS.map(lvl => (
                    <button
                      key={lvl}
                      id={`qr-error-${lvl}`}
                      onClick={() => setErrorLevel(lvl)}
                      style={{
                        flex: 1, padding: '6px 4px',
                        borderRadius: 8,
                        border: `1px solid ${errorLevel === lvl ? 'var(--accent-1)' : 'var(--border)'}`,
                        background: errorLevel === lvl ? 'rgba(99,102,241,0.12)' : 'var(--bg-base)',
                        color: errorLevel === lvl ? 'var(--accent-3)' : 'var(--text-secondary)',
                        fontSize: 12, fontWeight: 600, cursor: 'pointer',
                        transition: 'all 0.15s',
                      }}
                      title={
                        lvl === 'L' ? 'Low (7%)' :
                        lvl === 'M' ? 'Medium (15%)' :
                        lvl === 'Q' ? 'Quartile (25%)' :
                                       'High (30%)'
                      }
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Colors */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Palette size={13} style={{ color: 'var(--text-muted)' }} />
                  <label className="text-sm text-muted">{t('qrColors')}</label>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="text-sm text-muted" style={{ fontSize: 11 }}>{t('qrForeground')}</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                      <input
                        type="color"
                        value={fgColor}
                        onChange={e => setFgColor(e.target.value)}
                        style={{
                          width: 36, height: 36, padding: 2, cursor: 'pointer',
                          border: '1px solid var(--border)', borderRadius: 8,
                          background: 'var(--bg-base)',
                        }}
                      />
                      <input
                        className="input"
                        value={fgColor}
                        onChange={e => setFgColor(e.target.value)}
                        style={{ fontSize: 12, flex: 1 }}
                        maxLength={7}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-muted" style={{ fontSize: 11 }}>{t('qrBackground')}</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                      <input
                        type="color"
                        value={bgColor}
                        onChange={e => setBgColor(e.target.value)}
                        style={{
                          width: 36, height: 36, padding: 2, cursor: 'pointer',
                          border: '1px solid var(--border)', borderRadius: 8,
                          background: 'var(--bg-base)',
                        }}
                      />
                      <input
                        className="input"
                        value={bgColor}
                        onChange={e => setBgColor(e.target.value)}
                        style={{ fontSize: 12, flex: 1 }}
                        maxLength={7}
                      />
                    </div>
                  </div>
                </div>

                {/* Quick presets */}
                <div style={{ marginTop: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {[
                    { fg: '#ffffff', bg: '#1a1a2e', label: 'Dark' },
                    { fg: '#1a1a2e', bg: '#ffffff', label: 'Light' },
                    { fg: '#6366f1', bg: '#0f0f23', label: 'Indigo' },
                    { fg: '#22c55e', bg: '#0a1a0f', label: 'Green' },
                    { fg: '#f59e0b', bg: '#1a1000', label: 'Amber' },
                    { fg: '#ef4444', bg: '#1a0000', label: 'Red' },
                  ].map(preset => (
                    <button
                      key={preset.label}
                      onClick={() => { setFgColor(preset.fg); setBgColor(preset.bg); }}
                      title={preset.label}
                      style={{
                        width: 28, height: 28, borderRadius: 8, cursor: 'pointer',
                        border: '2px solid var(--border)',
                        background: `linear-gradient(135deg, ${preset.fg} 50%, ${preset.bg} 50%)`,
                        transition: 'transform 0.15s',
                      }}
                      onMouseEnter={e => e.target.style.transform = 'scale(1.15)'}
                      onMouseLeave={e => e.target.style.transform = 'scale(1)'}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ── Right Column: Preview ── */}
          <div style={{ position: 'sticky', top: 0 }}>
            <div className="card" style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              padding: 24, gap: 16,
            }}>
              <div className="text-sm text-muted" style={{
                fontWeight: 600, textTransform: 'uppercase',
                letterSpacing: '0.05em', fontSize: 10, alignSelf: 'flex-start',
              }}>
                {t('qrPreview')}
              </div>

              {/* QR Display */}
              <div style={{
                width: 220, height: 220,
                borderRadius: 16,
                border: '1px solid var(--border)',
                background: bgColor,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                overflow: 'hidden',
                position: 'relative',
                boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
              }}>
                {generating ? (
                  <Loader2 size={32} className="spin" style={{ color: fgColor, opacity: 0.5 }} />
                ) : qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="QR Code"
                    style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                  />
                ) : (
                  <div style={{ textAlign: 'center', padding: 20 }}>
                    <QrCode size={48} style={{ color: fgColor, opacity: 0.2, marginBottom: 10 }} />
                    <p style={{ fontSize: 11, color: fgColor, opacity: 0.4, lineHeight: 1.5 }}>
                      {t('qrEmptyState')}
                    </p>
                  </div>
                )}
              </div>

              {/* Content preview */}
              {content && (
                <div style={{
                  width: '100%', padding: '8px 12px',
                  background: 'var(--bg-base)',
                  borderRadius: 8, border: '1px solid var(--border)',
                }}>
                  <p style={{
                    fontSize: 11, color: 'var(--text-muted)',
                    wordBreak: 'break-all', margin: 0, lineHeight: 1.4,
                    maxHeight: 60, overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>
                    {content}
                  </p>
                </div>
              )}

              {/* Action buttons */}
              <div style={{ display: 'flex', gap: 8, width: '100%' }}>
                <button
                  id="qr-download-btn"
                  className="btn btn-primary"
                  onClick={handleDownload}
                  disabled={!qrDataUrl}
                  style={{ flex: 1 }}
                >
                  <Download size={14} />
                  {t('qrDownload')}
                </button>
                <button
                  id="qr-copy-btn"
                  className="btn btn-secondary btn-icon"
                  onClick={handleCopy}
                  disabled={!qrDataUrl}
                  title={t('qrCopy')}
                >
                  {copied ? <Check size={14} style={{ color: '#22c55e' }} /> : <Copy size={14} />}
                </button>
              </div>

              {/* Stats */}
              {qrDataUrl && (
                <div style={{
                  width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr',
                  gap: 8,
                }}>
                  {[
                    { label: 'Size', value: `${size}×${size}` },
                    { label: 'Error Corr.', value: errorLevel },
                    { label: 'Characters', value: content.length },
                    { label: 'Format', value: 'PNG' },
                  ].map(stat => (
                    <div key={stat.label} style={{
                      padding: '8px 10px',
                      background: 'var(--bg-base)',
                      borderRadius: 8, border: '1px solid var(--border)',
                      textAlign: 'center',
                    }}>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 2 }}>{stat.label}</div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-3)' }}>{stat.value}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
