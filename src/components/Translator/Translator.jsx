import { useState, useEffect } from 'react';
import { useAppStore } from '../../store';
import {
  Languages, Copy, Check, Volume2, ArrowRightLeft, Trash2, RotateCcw, Loader2
} from 'lucide-react';

const LANGUAGES = [
  { code: 'tr', name: 'Türkçe' },
  { code: 'en', name: 'English (İngilizce)' },
  { code: 'de', name: 'Deutsch (Almanca)' },
  { code: 'fr', name: 'Français (Fransızca)' },
  { code: 'ku', name: 'Kurdî (Kürtçe)' },
  { code: 'es', name: 'Español (İspanyolca)' },
  { code: 'it', name: 'Italiano (İtalyanca)' },
  { code: 'ru', name: 'Русский (Rusça)' },
  { code: 'ar', name: 'العربية (Arapça)' },
  { code: 'zh', name: '中文 (Çince)' },
  { code: 'ja', name: '日本語 (Japonca)' },
  { code: 'ko', name: '한국어 (Korece)' },
  { code: 'pt', name: 'Português (Portekizce)' },
  { code: 'hi', name: 'हिन्दी (Hintçe)' },
];

export default function Translator() {
  const { t, addToast } = useAppStore();

  const [sourceLang, setSourceLang] = useState('auto');
  const [targetLang, setTargetLang] = useState('tr');
  const [sourceText, setSourceText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState([]);

  // Auto translate on input change with debounce
  useEffect(() => {
    if (!sourceText.trim()) {
      setTranslatedText('');
      return;
    }

    const timer = setTimeout(() => {
      handleTranslate();
    }, 500);

    return () => clearTimeout(timer);
  }, [sourceText, sourceLang, targetLang]);

  const handleTranslate = async () => {
    if (!sourceText.trim()) return;

    setIsTranslating(true);
    try {
      // MyMemory Translate API (Free, fast, supports Kurdish ku/kmr and all requested languages)
      const srcCode = sourceLang === 'auto' ? 'autodetect' : sourceLang;
      const langPair = `${srcCode}|${targetLang}`;
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(sourceText.trim())}&langpair=${langPair}`;

      const res = await fetch(url);
      const data = await res.json();

      if (data && data.responseData && data.responseData.translatedText) {
        const result = data.responseData.translatedText;
        setTranslatedText(result);

        // Add to history if unique
        setHistory(prev => {
          const item = {
            id: Date.now(),
            from: sourceLang,
            to: targetLang,
            src: sourceText.trim(),
            tgt: result,
          };
          return [item, ...prev.filter(h => h.src !== sourceText.trim()).slice(0, 15)];
        });
      } else {
        setTranslatedText('Çeviri yapılırken bir hata oluştu.');
      }
    } catch (err) {
      console.error('Translation error:', err);
      // Fallback message
      setTranslatedText('Bağlantı hatası: İnternet bağlantınızı kontrol edin.');
    } finally {
      setIsTranslating(false);
    }
  };

  const swapLanguages = () => {
    if (sourceLang === 'auto') {
      setSourceLang(targetLang);
      setTargetLang('tr');
    } else {
      const temp = sourceLang;
      setSourceLang(targetLang);
      setTargetLang(temp);
    }
    setSourceText(translatedText);
    setTranslatedText(sourceText);
  };

  const copyToClipboard = (text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopied(true);
    addToast('Panoya kopyalandı!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const speakText = (text, lang) => {
    if (!text || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'auto' ? 'tr-TR' : lang;
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="page-container" style={{ padding: '24px', maxWidth: 960, margin: '0 auto', width: '100%' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <div style={{
          padding: 10, borderRadius: 'var(--radius-md)',
          background: 'rgba(99,102,241,0.15)', color: 'var(--accent-1)'
        }}>
          <Languages size={24} />
        </div>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Anlık Çeviri / Translator</h1>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
            Metinlerinizi Türkçe, İngilizce, Kürtçe, Almanca, Fransızca ve daha bir çok dile hızlıca çevirin.
          </p>
        </div>
      </div>

      {/* Language Selector Bar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '12px 16px', background: 'var(--bg-elevated)',
        border: '1px solid var(--border)', borderRadius: 'var(--radius-md)',
        marginBottom: 16, flexWrap: 'wrap'
      }}>
        {/* Source Language */}
        <select
          value={sourceLang}
          onChange={e => setSourceLang(e.target.value)}
          className="input"
          style={{ flex: 1, minWidth: 160, fontSize: 13, fontWeight: 600, padding: '8px 12px' }}
        >
          <option value="auto">✨ Otomatik Algıla (Auto)</option>
          {LANGUAGES.map(l => (
            <option key={l.code} value={l.code}>{l.name}</option>
          ))}
        </select>

        {/* Swap Button */}
        <button
          onClick={swapLanguages}
          className="btn-secondary"
          style={{ padding: 8, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          title="Dilleri Değiştir"
        >
          <ArrowRightLeft size={16} />
        </button>

        {/* Target Language */}
        <select
          value={targetLang}
          onChange={e => setTargetLang(e.target.value)}
          className="input"
          style={{ flex: 1, minWidth: 160, fontSize: 13, fontWeight: 600, padding: '8px 12px' }}
        >
          {LANGUAGES.map(l => (
            <option key={l.code} value={l.code}>{l.name}</option>
          ))}
        </select>
      </div>

      {/* Dual Box Translation Area */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, marginBottom: 24 }}>
        {/* Source Box */}
        <div style={{
          display: 'flex', flexDirection: 'column',
          background: 'var(--bg-elevated)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)', padding: 14, minHeight: 220
        }}>
          <textarea
            value={sourceText}
            onChange={e => setSourceText(e.target.value)}
            placeholder="Çevirmek istediğiniz metni buraya yazın veya yapıştırın..."
            style={{
              flex: 1, width: '100%', background: 'transparent', border: 'none',
              outline: 'none', resize: 'none', color: 'var(--text-main)',
              fontSize: 14, fontFamily: 'inherit', lineHeight: 1.5, minHeight: 140
            }}
          />
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            borderTop: '1px solid var(--border)', paddingTop: 10, marginTop: 10
          }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {sourceText.length} karakter
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              {sourceText && (
                <>
                  <button
                    onClick={() => speakText(sourceText, sourceLang)}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}
                    title="Sesli Oku"
                  >
                    <Volume2 size={16} />
                  </button>
                  <button
                    onClick={() => setSourceText('')}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}
                    title="Temizle"
                  >
                    <Trash2 size={16} />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Target Box */}
        <div style={{
          display: 'flex', flexDirection: 'column',
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)', padding: 14, minHeight: 220,
          position: 'relative'
        }}>
          {isTranslating ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: 'var(--text-muted)', fontSize: 13 }}>
              <Loader2 size={18} className="spin" style={{ color: 'var(--accent-1)' }} />
              <span>Çevriliyor...</span>
            </div>
          ) : (
            <div style={{
              flex: 1, color: translatedText ? 'var(--text-main)' : 'var(--text-muted)',
              fontSize: 14, lineHeight: 1.5, whiteSpace: 'pre-wrap'
            }}>
              {translatedText || 'Çeviri sonucu burada görünecek...'}
            </div>
          )}

          <div style={{
            display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 6,
            borderTop: '1px solid var(--border)', paddingTop: 10, marginTop: 10
          }}>
            {translatedText && (
              <>
                <button
                  onClick={() => speakText(translatedText, targetLang)}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}
                  title="Sesli Oku"
                >
                  <Volume2 size={16} />
                </button>
                <button
                  onClick={() => copyToClipboard(translatedText)}
                  style={{ background: 'none', border: 'none', color: copied ? 'var(--accent-1)' : 'var(--text-muted)', cursor: 'pointer', padding: 4 }}
                  title="Kopyala"
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Translation History */}
      {history.length > 0 && (
        <div style={{
          background: 'var(--bg-elevated)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)', padding: 16
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
              <RotateCcw size={14} /> Son Çeviriler
            </h3>
            <button
              onClick={() => setHistory([])}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 12 }}
            >
              Geçmişi Temizle
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {history.map(item => (
              <div
                key={item.id}
                onClick={() => {
                  setSourceLang(item.from);
                  setTargetLang(item.to);
                  setSourceText(item.src);
                }}
                style={{
                  padding: '10px 12px', background: 'var(--bg-card)',
                  borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)',
                  cursor: 'pointer', display: 'flex', justifyContent: 'space-between',
                  alignItems: 'center', gap: 12, fontSize: 13
                }}
                className="hover-bright"
              >
                <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  <span style={{ fontWeight: 600, color: 'var(--accent-3)' }}>{item.src}</span>
                  <span style={{ color: 'var(--text-muted)', margin: '0 8px' }}>→</span>
                  <span>{item.tgt}</span>
                </div>
                <span style={{ fontSize: 10, background: 'var(--bg-elevated)', padding: '2px 6px', borderRadius: 4, color: 'var(--text-muted)', flexShrink: 0 }}>
                  {item.from.toUpperCase()} - {item.to.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
