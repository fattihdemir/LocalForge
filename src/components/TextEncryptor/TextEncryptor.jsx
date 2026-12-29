import { useState } from 'react';
import { useAppStore } from '../../store';
import { Lock, Unlock, Copy, Check, Trash2, Eye, EyeOff, Shield } from 'lucide-react';

// ── AES-GCM helpers using Web Crypto API ─────────────────────────────────────
async function deriveKey(password, salt) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 200_000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false, ['encrypt', 'decrypt']
  );
}

async function encryptText(text, password) {
  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv   = crypto.getRandomValues(new Uint8Array(12));
  const key  = await deriveKey(password, salt);
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv }, key, enc.encode(text)
  );
  // Pack: salt(16) + iv(12) + ciphertext
  const buf = new Uint8Array(16 + 12 + ciphertext.byteLength);
  buf.set(salt, 0);
  buf.set(iv, 16);
  buf.set(new Uint8Array(ciphertext), 28);
  return btoa(String.fromCharCode(...buf));
}

async function decryptText(b64, password) {
  const buf  = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const salt = buf.slice(0, 16);
  const iv   = buf.slice(16, 28);
  const data = buf.slice(28);
  const key  = await deriveKey(password, salt);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
  return new TextDecoder().decode(plain);
}
// ─────────────────────────────────────────────────────────────────────────────

export default function TextEncryptor() {
  const { t, addToast } = useAppStore();

  const [input, setInput]       = useState('');
  const [password, setPassword] = useState('');
  const [output, setOutput]     = useState('');
  const [status, setStatus]     = useState(null); // 'success' | 'error' | null
  const [showPass, setShowPass] = useState(false);
  const [copied, setCopied]     = useState(false);
  const [loading, setLoading]   = useState(false);

  const run = async (mode) => {
    if (!input.trim()) { addToast('Please enter some text', 'error'); return; }
    if (!password)     { addToast('Please enter a password', 'error'); return; }
    setLoading(true);
    setStatus(null);
    try {
      const result = mode === 'encrypt'
        ? await encryptText(input, password)
        : await decryptText(input.trim(), password);
      setOutput(result);
      setStatus('success');
    } catch {
      setOutput('');
      setStatus('error');
      addToast(t('encError'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const copyOutput = () => {
    if (!output) return;
    navigator.clipboard.writeText(output);
    setCopied(true);
    addToast(t('encCopy'), 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const clear = () => {
    setInput(''); setPassword(''); setOutput(''); setStatus(null);
  };

  return (
    <div className="page-container" style={{ padding: 24, maxWidth: 820, margin: '0 auto', width: '100%' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
        <div style={{ padding: 10, borderRadius: 'var(--radius-md)', background: 'var(--accent-soft)', color: 'var(--accent-2)' }}>
          <Shield size={24} />
        </div>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>
            {t('textEncryptor')}
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
            AES-256-GCM · Web Crypto API · 100% Local
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 16 }}>
        {/* Input */}
        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display:'block', marginBottom: 6 }}>
            {t('encInput')}
          </label>
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Type or paste text here..."
            rows={6}
            style={{
              width: '100%', resize: 'vertical', padding: '12px 14px',
              background: 'var(--bg-elevated)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)', color: 'var(--text-main)',
              fontSize: 13, fontFamily: "'JetBrains Mono', monospace",
              outline: 'none', boxSizing: 'border-box',
            }}
          />
        </div>

        {/* Password */}
        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display:'block', marginBottom: 6 }}>
            {t('encPassword')}
          </label>
          <div style={{ position: 'relative' }}>
            <input
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter a strong password..."
              style={{
                width: '100%', padding: '10px 40px 10px 14px',
                background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)', color: 'var(--text-main)',
                fontSize: 14, outline: 'none', boxSizing: 'border-box',
              }}
            />
            <button onClick={() => setShowPass(v => !v)} title={t('encShowPass')}
              style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                       background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            id="btn-encrypt"
            onClick={() => run('encrypt')}
            disabled={loading}
            style={{
              flex: 1, minWidth: 140, padding: '11px 20px',
              background: 'var(--accent-grad)',
              color: 'var(--accent-ink)', border: 'none', borderRadius: 'var(--radius-md)',
              fontWeight: 600, fontSize: 14, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              opacity: loading ? 0.7 : 1, transition: 'opacity 0.2s',
            }}>
            <Lock size={15} />
            {loading ? '...' : t('encEncrypt')}
          </button>
          <button
            id="btn-decrypt"
            onClick={() => run('decrypt')}
            disabled={loading}
            style={{
              flex: 1, minWidth: 140, padding: '11px 20px',
              background: 'var(--bg-elevated)',
              color: 'var(--text-primary)', border: '1px solid var(--border-hover)', borderRadius: 'var(--radius-md)',
              fontWeight: 600, fontSize: 14, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              opacity: loading ? 0.7 : 1, transition: 'opacity 0.2s',
            }}>
            <Unlock size={15} />
            {loading ? '...' : t('encDecrypt')}
          </button>
          <button onClick={clear} title={t('encClear')} className="btn-secondary"
            style={{ padding: '11px 16px', display:'flex', alignItems:'center', gap: 6 }}>
            <Trash2 size={14} /> {t('encClear')}
          </button>
        </div>

        {/* Output */}
        {output && (
          <div style={{
            background: status === 'success' ? 'rgba(16,185,129,0.06)' : 'rgba(239,68,68,0.06)',
            border: `1px solid ${status === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
            borderRadius: 'var(--radius-md)', padding: 16,
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: status === 'success' ? '#10b981' : '#ef4444' }}>
                {status === 'success' ? `✓ ${t('encOutput')}` : `✗ ${t('encError')}`}
              </span>
              <button onClick={copyOutput} className="btn-secondary"
                style={{ padding: '4px 10px', fontSize: 12, display:'flex', alignItems:'center', gap:4 }}>
                {copied ? <Check size={12} /> : <Copy size={12} />}
                {t('encCopy')}
              </button>
            </div>
            <pre style={{
              margin: 0, fontSize: 12, fontFamily: "'JetBrains Mono', monospace",
              wordBreak: 'break-all', whiteSpace: 'pre-wrap',
              color: 'var(--text-main)', lineHeight: 1.6,
            }}>{output}</pre>
          </div>
        )}

        {/* Info card */}
        <div style={{
          padding: '12px 16px', background: 'var(--bg-elevated)',
          border: '1px solid var(--border)', borderRadius: 'var(--radius-md)',
          fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6,
        }}>
          🔒 <strong>AES-256-GCM</strong> · PBKDF2 key derivation (200k iterations) · 
          Random salt + IV per encryption · <strong>Zero data leaves your device</strong>
        </div>
      </div>
    </div>
  );
}
