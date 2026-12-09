import { useState, useCallback } from 'react';
import { useAppStore } from '../../store';
import {
  FileSymlink, FolderOpen, Play, Trash2,
  CheckCircle2, XCircle, Clock, ChevronRight
} from 'lucide-react';
import { open } from '@tauri-apps/plugin-dialog';
import { rename } from '@tauri-apps/plugin-fs';

export default function ExtensionChanger() {
  const { t, addToast } = useAppStore();

  const [files, setFiles]     = useState([]); // { path, name, oldExt, newName, status }
  const [newExt, setNewExt]   = useState('');
  const [running, setRunning] = useState(false);

  const addFiles = async () => {
    try {
      const selected = await open({ multiple: true, filters: [{ name: 'All Files', extensions: ['*'] }] });
      if (!selected) return;
      const paths = Array.isArray(selected) ? selected : [selected];
      setFiles(prev => {
        const existing = new Set(prev.map(f => f.path));
        const newFiles = paths
          .filter(p => !existing.has(p))
          .map(p => {
            const parts = p.replace(/\\/g, '/').split('/');
            const name  = parts[parts.length - 1];
            const dotIdx = name.lastIndexOf('.');
            const baseName = dotIdx > 0 ? name.slice(0, dotIdx) : name;
            const oldExt   = dotIdx > 0 ? name.slice(dotIdx + 1) : '';
            return { path: p, name, baseName, oldExt, status: 'pending' };
          });
        return [...prev, ...newFiles];
      });
    } catch { addToast('Could not open file picker', 'error'); }
  };

  const getNewName = useCallback((baseName, ext) => {
    const cleanExt = ext.replace(/^\.+/, '');
    return cleanExt ? `${baseName}.${cleanExt}` : baseName;
  }, []);

  const getNewPath = (filePath, baseName, ext) => {
    const dir = filePath.replace(/\\/g, '/').split('/').slice(0, -1).join('/');
    return `${dir}/${getNewName(baseName, ext)}`;
  };

  const handleApply = async () => {
    if (!newExt.trim()) { addToast('Please enter a new extension', 'error'); return; }
    if (files.length === 0) { addToast('No files selected', 'error'); return; }

    setRunning(true);
    const updated = [...files];

    for (let i = 0; i < updated.length; i++) {
      if (updated[i].status === 'done') continue;
      const file    = updated[i];
      const newPath = getNewPath(file.path, file.baseName, newExt);
      try {
        await rename(file.path, newPath);
        updated[i] = { ...file, status: 'done', newPath };
      } catch (err) {
        updated[i] = { ...file, status: 'error', error: err.message };
      }
      setFiles([...updated]);
    }

    setRunning(false);
    const doneCount  = updated.filter(f => f.status === 'done').length;
    const errorCount = updated.filter(f => f.status === 'error').length;
    if (doneCount > 0)  addToast(`${doneCount} file(s) renamed successfully`, 'success');
    if (errorCount > 0) addToast(`${errorCount} file(s) failed`, 'error');
  };

  const removeFile = (path) => setFiles(f => f.filter(x => x.path !== path));
  const clearAll   = () => setFiles([]);

  const pendingCount = files.filter(f => f.status === 'pending').length;

  return (
    <div className="page-container" style={{ padding: 24, maxWidth: 900, margin: '0 auto', width: '100%' }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:24 }}>
        <div style={{ padding:10, borderRadius:'var(--radius-md)', background:'rgba(245,158,11,0.15)', color:'#f59e0b' }}>
          <FileSymlink size={24} />
        </div>
        <div>
          <h1 style={{ fontSize:20, fontWeight:700, margin:0 }}>{t('extensionChanger')}</h1>
          <p style={{ fontSize:13, color:'var(--text-muted)', margin:0 }}>{t('exHint')}</p>
        </div>
      </div>

      {/* Controls */}
      <div style={{
        display:'flex', alignItems:'center', gap:10, flexWrap:'wrap',
        padding:'14px 16px', background:'var(--bg-elevated)',
        border:'1px solid var(--border)', borderRadius:'var(--radius-md)',
        marginBottom:16,
      }}>
        <button onClick={addFiles} className="btn-secondary"
          style={{ padding:'8px 14px', display:'flex', alignItems:'center', gap:6, fontWeight:600 }}>
          <FolderOpen size={15} /> {t('exSelectFiles')}
        </button>

        <div style={{ flex:1, display:'flex', alignItems:'center', gap:8, minWidth:200 }}>
          <span style={{ fontSize:13, color:'var(--text-muted)', whiteSpace:'nowrap' }}>
            {t('exNewExt')}:
          </span>
          <div style={{ position:'relative', display:'flex', alignItems:'center' }}>
            <span style={{ position:'absolute', left:10, fontSize:14, color:'var(--text-muted)', fontWeight:700 }}>.</span>
            <input
              value={newExt}
              onChange={e => setNewExt(e.target.value.replace(/[^a-zA-Z0-9]/g, '').toLowerCase())}
              placeholder="png"
              maxLength={10}
              style={{
                paddingLeft:22, paddingRight:10, paddingTop:8, paddingBottom:8,
                background:'var(--bg-card)', border:'1px solid var(--border)',
                borderRadius:'var(--radius-sm)', color:'var(--text-main)',
                fontSize:14, fontWeight:600, width:100, outline:'none',
              }}
            />
          </div>
        </div>

        <div style={{ marginLeft:'auto', display:'flex', gap:8 }}>
          {files.length > 0 && (
            <button onClick={clearAll} className="btn-secondary"
              style={{ padding:'8px 12px', display:'flex', alignItems:'center', gap:4, fontSize:13 }}>
              <Trash2 size={14} /> {t('exClear')}
            </button>
          )}
          <button
            onClick={handleApply}
            disabled={running || pendingCount === 0 || !newExt.trim()}
            style={{
              padding:'8px 18px', display:'flex', alignItems:'center', gap:6,
              background: running || pendingCount === 0 || !newExt.trim()
                ? 'var(--bg-card)' : 'linear-gradient(135deg, #f59e0b, #d97706)',
              color: running || pendingCount === 0 || !newExt.trim() ? 'var(--text-muted)' : '#fff',
              border:'none', borderRadius:'var(--radius-md)', fontWeight:600,
              fontSize:14, cursor: running ? 'wait' : 'pointer', transition:'all 0.2s',
            }}>
            <Play size={14} /> {t('exApply')} {pendingCount > 0 ? `(${pendingCount})` : ''}
          </button>
        </div>
      </div>

      {/* Preview table */}
      {files.length === 0 ? (
        <div style={{
          textAlign:'center', padding:'60px 20px',
          border:'2px dashed var(--border)', borderRadius:'var(--radius-md)',
          color:'var(--text-muted)',
        }}>
          <FileSymlink size={48} style={{ opacity:0.3, marginBottom:12 }} />
          <p style={{ fontSize:15, fontWeight:500 }}>{t('exSelectFiles')}</p>
          <p style={{ fontSize:13 }}>Supports any file extension</p>
        </div>
      ) : (
        <div style={{
          background:'var(--bg-elevated)', border:'1px solid var(--border)',
          borderRadius:'var(--radius-md)', overflow:'hidden',
        }}>
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
            <thead>
              <tr style={{ borderBottom:'1px solid var(--border)' }}>
                {[t('exOldName'), '', t('exNewName'), t('exStatus'), ''].map((h, i) => (
                  <th key={i} style={{
                    padding:'10px 14px', textAlign:'left', fontSize:11,
                    fontWeight:600, color:'var(--text-muted)', background:'var(--bg-card)',
                    whiteSpace:'nowrap',
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {files.map((file, i) => {
                const newName = newExt.trim() ? getNewName(file.baseName, newExt) : file.name;
                const changed = newName !== file.name;
                return (
                  <tr key={file.path} style={{
                    borderBottom:'1px solid rgba(255,255,255,0.04)',
                    background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)',
                  }}>
                    <td style={{ padding:'10px 14px', color:'var(--text-secondary)', maxWidth:220, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                      {file.name}
                    </td>
                    <td style={{ padding:'10px 6px', color:'var(--text-muted)' }}>
                      <ChevronRight size={14} />
                    </td>
                    <td style={{ padding:'10px 14px', fontWeight: changed ? 600 : 400, color: changed ? 'var(--accent-3)' : 'var(--text-muted)', maxWidth:220, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                      {newName}
                    </td>
                    <td style={{ padding:'10px 14px' }}>
                      {file.status === 'pending' && <span style={{ display:'flex', alignItems:'center', gap:4, color:'var(--text-muted)', fontSize:12 }}><Clock size={13} /> Pending</span>}
                      {file.status === 'done'    && <span style={{ display:'flex', alignItems:'center', gap:4, color:'#10b981', fontSize:12 }}><CheckCircle2 size={13} /> {t('exSuccess')}</span>}
                      {file.status === 'error'   && <span style={{ display:'flex', alignItems:'center', gap:4, color:'#ef4444', fontSize:12, title:file.error }}><XCircle size={13} /> Failed</span>}
                    </td>
                    <td style={{ padding:'10px 8px' }}>
                      <button onClick={() => removeFile(file.path)}
                        style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', padding:2 }}>
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
