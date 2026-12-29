import { useState, useRef, useEffect, useCallback } from 'react';
import { useAppStore } from '../../store';
import {
  Camera, FolderOpen, Clipboard, Save, Copy, Trash2,
  Pen, Type, Square, ArrowRight, Highlighter,
  Minus, Plus, RotateCcw, Check
} from 'lucide-react';
import { open, save } from '@tauri-apps/plugin-dialog';
import { readFile, writeFile } from '@tauri-apps/plugin-fs';

const TOOLS = [
  { id: 'pen',       icon: Pen,         label: 'ssPen' },
  { id: 'text',      icon: Type,         label: 'ssText' },
  { id: 'rect',      icon: Square,       label: 'ssRect' },
  { id: 'arrow',     icon: ArrowRight,   label: 'ssArrow' },
  { id: 'highlight', icon: Highlighter,  label: 'ssHighlight' },
];

const COLORS = ['#ef4444','#f97316','#eab308','#22c55e','#3b82f6','#8b5cf6','#ec4899','#fff','#000'];

export default function ScreenshotTool() {
  const { t, addToast } = useAppStore();

  const canvasRef     = useRef(null);
  const overlayRef    = useRef(null);
  const [image, setImage]       = useState(null); // HTMLImageElement
  const [tool, setTool]         = useState('pen');
  const [color, setColor]       = useState('#ef4444');
  const [brushSize, setBrushSize] = useState(3);
  const [drawing, setDrawing]   = useState(false);
  const [startPt, setStartPt]   = useState(null);
  const [history, setHistory]   = useState([]);
  const [textInput, setTextInput] = useState({ active: false, x: 0, y: 0, value: '' });
  const [copied, setCopied]     = useState(false);

  // Draw image onto canvas
  const drawImage = useCallback((img) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width  = img.naturalWidth  || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    setHistory([canvas.toDataURL()]);
  }, []);

  const loadImageData = useCallback((src) => {
    const img = new Image();
    img.onload = () => { setImage(img); drawImage(img); };
    img.src = src;
  }, [drawImage]);

  // Open image file
  const handleOpen = async () => {
    try {
      const filePath = await open({ filters: [{ name: 'Image', extensions: ['png','jpg','jpeg','gif','bmp','webp'] }] });
      if (!filePath) return;
      const bytes = await readFile(filePath);
      const blob  = new Blob([bytes]);
      const url   = URL.createObjectURL(blob);
      loadImageData(url);
    } catch { addToast('Could not open image', 'error'); }
  };

  // Paste from clipboard
  const handlePaste = useCallback(async () => {
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        for (const type of item.types) {
          if (type.startsWith('image/')) {
            const blob = await item.getType(type);
            loadImageData(URL.createObjectURL(blob));
            return;
          }
        }
      }
      addToast('No image in clipboard', 'error');
    } catch {
      addToast('Paste failed — try Ctrl+V on the canvas', 'error');
    }
  }, [loadImageData, addToast]);

  // Ctrl+V listener
  useEffect(() => {
    const handler = async (e) => {
      if (e.ctrlKey && e.key === 'v') {
        const items = e.clipboardData?.items;
        if (!items) return;
        for (const item of items) {
          if (item.type.startsWith('image/')) {
            const blob = item.getAsFile();
            if (blob) { loadImageData(URL.createObjectURL(blob)); return; }
          }
        }
      }
    };
    window.addEventListener('paste', handler);
    return () => window.removeEventListener('paste', handler);
  }, [loadImageData]);

  const getPos = (e) => {
    const canvas = canvasRef.current;
    const rect   = canvas.getBoundingClientRect();
    const scaleX = canvas.width  / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top)  * scaleY,
    };
  };

  const saveSnapshot = () => {
    setHistory(h => [...h.slice(-19), canvasRef.current.toDataURL()]);
  };

  const undo = () => {
    if (history.length <= 1) return;
    const prev = history[history.length - 2];
    setHistory(h => h.slice(0, -1));
    loadImageData(prev);
  };

  // ── Drawing handlers ──────────────────────────────────────────────────────
  const onMouseDown = (e) => {
    if (!image) return;
    if (tool === 'text') {
      const pos = getPos(e);
      setTextInput({ active: true, x: e.clientX, y: e.clientY, canvasX: pos.x, canvasY: pos.y, value: '' });
      return;
    }
    saveSnapshot();
    setDrawing(true);
    const pos = getPos(e);
    setStartPt(pos);
    if (tool === 'pen' || tool === 'highlight') {
      const ctx = canvasRef.current.getContext('2d');
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    }
  };

  const onMouseMove = (e) => {
    if (!drawing || !image) return;
    const ctx = canvasRef.current.getContext('2d');
    const pos = getPos(e);

    if (tool === 'pen') {
      ctx.lineWidth   = brushSize;
      ctx.strokeStyle = color;
      ctx.lineCap     = 'round';
      ctx.lineJoin    = 'round';
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    } else if (tool === 'highlight') {
      ctx.lineWidth   = brushSize * 6;
      ctx.strokeStyle = color.replace(/[^,]+(?=\))/, '0.35');
      ctx.globalAlpha = 0.5;
      ctx.lineCap     = 'square';
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (tool === 'rect' || tool === 'arrow') {
      // Restore last snapshot while dragging
      const snap = new Image();
      snap.src = history[history.length - 1];
      snap.onload = () => {
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        ctx.drawImage(snap, 0, 0);
        ctx.lineWidth   = brushSize;
        ctx.strokeStyle = color;
        if (tool === 'rect') {
          ctx.strokeRect(startPt.x, startPt.y, pos.x - startPt.x, pos.y - startPt.y);
        } else {
          // Arrow
          ctx.beginPath();
          ctx.moveTo(startPt.x, startPt.y);
          ctx.lineTo(pos.x, pos.y);
          ctx.stroke();
          const angle = Math.atan2(pos.y - startPt.y, pos.x - startPt.x);
          const len = 12;
          ctx.beginPath();
          ctx.moveTo(pos.x, pos.y);
          ctx.lineTo(pos.x - len * Math.cos(angle - 0.4), pos.y - len * Math.sin(angle - 0.4));
          ctx.lineTo(pos.x - len * Math.cos(angle + 0.4), pos.y - len * Math.sin(angle + 0.4));
          ctx.closePath();
          ctx.fillStyle = color;
          ctx.fill();
        }
      };
    }
  };

  const onMouseUp = () => { setDrawing(false); setStartPt(null); };

  const commitText = () => {
    if (!textInput.value.trim()) { setTextInput(v => ({ ...v, active: false })); return; }
    saveSnapshot();
    const ctx = canvasRef.current.getContext('2d');
    ctx.font      = `${brushSize * 6 + 10}px Inter, sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(textInput.value, textInput.canvasX, textInput.canvasY);
    setTextInput({ active: false, x: 0, y: 0, value: '' });
  };

  const clearCanvas = () => {
    if (!image) return;
    drawImage(image);
    setHistory([canvasRef.current.toDataURL()]);
  };

  const handleSave = async () => {
    try {
      const filePath = await save({
        defaultPath: 'annotated.png',
        filters: [{ name: 'PNG Image', extensions: ['png'] }]
      });
      if (!filePath) return;
      const dataUrl = canvasRef.current.toDataURL('image/png');
      const base64  = dataUrl.split(',')[1];
      const bytes   = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
      await writeFile(filePath, bytes);
      addToast('Image saved!', 'success');
    } catch { addToast('Could not save image', 'error'); }
  };

  const handleCopy = async () => {
    try {
      const blob = await new Promise(res => canvasRef.current.toBlob(res, 'image/png'));
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopied(true);
      addToast('Copied to clipboard!', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch { addToast('Copy failed', 'error'); }
  };

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%', overflow:'hidden' }}>
      {/* Toolbar */}
      <div style={{
        display:'flex', alignItems:'center', gap:6, flexWrap:'wrap',
        padding:'8px 12px', borderBottom:'1px solid var(--border)',
        background:'var(--bg-elevated)', flexShrink:0,
      }}>
        {/* File actions */}
        <button onClick={handleOpen} className="btn-secondary"
          style={{ padding:'5px 10px', fontSize:12, display:'flex', alignItems:'center', gap:4 }}>
          <FolderOpen size={13} /> {t('ssOpen')}
        </button>
        <button onClick={handlePaste} className="btn-secondary"
          style={{ padding:'5px 10px', fontSize:12, display:'flex', alignItems:'center', gap:4 }}>
          <Clipboard size={13} /> {t('ssPaste')}
        </button>

        <div style={{ width:1, height:20, background:'var(--border)', margin:'0 2px' }} />

        {/* Tool selector */}
        {TOOLS.map(({ id, icon: Icon, label }) => (
          <button key={id} onClick={() => setTool(id)} title={t(label)}
            style={{
              padding:'5px 8px', border:'1px solid var(--border)', borderRadius:4,
              cursor:'pointer', display:'flex', alignItems:'center', gap:4, fontSize:12,
              background: tool === id ? 'var(--accent-1)' : 'var(--bg-card)',
              color: tool === id ? '#fff' : 'var(--text-secondary)',
            }}>
            <Icon size={13} />
          </button>
        ))}

        <div style={{ width:1, height:20, background:'var(--border)', margin:'0 2px' }} />

        {/* Colors */}
        {COLORS.map(c => (
          <button key={c} onClick={() => setColor(c)} title={c}
            style={{
              width:20, height:20, borderRadius:'50%', background:c, border:'none', cursor:'pointer',
              outline: color === c ? '2px solid var(--accent-1)' : '2px solid transparent',
              outlineOffset: 1, flexShrink:0,
            }} />
        ))}

        <div style={{ width:1, height:20, background:'var(--border)', margin:'0 2px' }} />

        {/* Brush size */}
        <Minus size={12} style={{ color:'var(--text-muted)', cursor:'pointer' }}
          onClick={() => setBrushSize(s => Math.max(1,s-1))} />
        <span style={{ fontSize:12, minWidth:16, textAlign:'center', color:'var(--text-secondary)' }}>{brushSize}</span>
        <Plus size={12} style={{ color:'var(--text-muted)', cursor:'pointer' }}
          onClick={() => setBrushSize(s => Math.min(20,s+1))} />

        <div style={{ marginLeft:'auto', display:'flex', gap:6 }}>
          <button onClick={undo} title={t('ssUndo')} className="btn-secondary"
            style={{ padding:'5px 8px', display:'flex', alignItems:'center', gap:4, fontSize:12 }}>
            <RotateCcw size={13} /> {t('ssUndo')}
          </button>
          <button onClick={clearCanvas} title={t('ssClear')} className="btn-secondary"
            style={{ padding:'5px 8px', display:'flex', alignItems:'center', gap:4, fontSize:12 }}>
            <Trash2 size={13} /> {t('ssClear')}
          </button>
          <button onClick={handleCopy} className="btn-secondary"
            style={{ padding:'5px 10px', display:'flex', alignItems:'center', gap:4, fontSize:12 }}>
            {copied ? <Check size={13} /> : <Copy size={13} />} {t('ssCopy')}
          </button>
          <button onClick={handleSave}
            style={{
              padding:'5px 12px', display:'flex', alignItems:'center', gap:4, fontSize:12,
              background:'var(--accent-1)', color:'#fff', border:'none', borderRadius:'var(--radius-sm)',
              cursor:'pointer', fontWeight:600,
            }}>
            <Save size={13} /> {t('ssSave')}
          </button>
        </div>
      </div>

      {/* Canvas area */}
      <div style={{ flex:1, overflow:'auto', background:'var(--bg-base)', display:'flex', alignItems:'center', justifyContent:'center', position:'relative' }}>
        {!image ? (
          <div style={{ textAlign:'center', color:'rgba(255,255,255,0.3)' }}>
            <Camera size={64} style={{ marginBottom:16, opacity:0.4 }} />
            <p style={{ fontSize:15, fontWeight:500 }}>{t('ssHint')}</p>
            <p style={{ fontSize:12, marginTop:8 }}>Ctrl+V to paste a screenshot</p>
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={onMouseUp}
            style={{
              maxWidth:'100%', maxHeight:'100%', cursor: tool === 'text' ? 'text' : 'crosshair',
              display:'block', boxShadow:'0 8px 32px rgba(0,0,0,0.5)',
            }}
          />
        )}

        {/* Floating text input */}
        {textInput.active && (
          <input
            autoFocus
            value={textInput.value}
            onChange={e => setTextInput(v => ({ ...v, value: e.target.value }))}
            onBlur={commitText}
            onKeyDown={e => { if (e.key === 'Enter') commitText(); if (e.key === 'Escape') setTextInput(v => ({ ...v, active: false })); }}
            style={{
              position:'fixed', left: textInput.x, top: textInput.y,
              background:'rgba(0,0,0,0.75)', border:`2px solid ${color}`,
              color: color, fontSize: brushSize * 6 + 10,
              padding:'2px 8px', borderRadius:4, outline:'none', minWidth:120,
              fontFamily:'Inter, sans-serif', zIndex:999,
            }}
            placeholder="Type text..."
          />
        )}
      </div>
    </div>
  );
}
