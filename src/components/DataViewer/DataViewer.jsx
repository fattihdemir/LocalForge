import { useState, useRef, useCallback } from 'react';
import { useAppStore } from '../../store';
import Papa from 'papaparse';
import {
  Table2, FolderOpen, Download, Search, ChevronUp, ChevronDown,
  Code2, Save
} from 'lucide-react';
import { open, save } from '@tauri-apps/plugin-dialog';
import { readTextFile, writeTextFile } from '@tauri-apps/plugin-fs';

export default function DataViewer() {
  const { t, addToast } = useAppStore();

  const [fileType, setFileType]   = useState(null); // 'json' | 'csv'
  const [fileName, setFileName]   = useState('');
  const [headers, setHeaders]     = useState([]);
  const [rows, setRows]           = useState([]);
  const [editedRows, setEditedRows] = useState([]);
  const [jsonRaw, setJsonRaw]     = useState(null);
  const [viewMode, setViewMode]   = useState('table'); // 'table' | 'raw'
  const [search, setSearch]       = useState('');
  const [sort, setSort]           = useState({ col: null, dir: 'asc' });
  const [isDragging, setIsDragging] = useState(false);
  const dropRef = useRef(null);

  const loadCSV = useCallback((text, name) => {
    const result = Papa.parse(text, { header: true, skipEmptyLines: true });
    const h = result.meta.fields || [];
    const r = result.data;
    setFileType('csv'); setFileName(name);
    setHeaders(h); setRows(r); setEditedRows(r.map(row => ({ ...row })));
    setJsonRaw(null); setSearch(''); setSort({ col: null, dir: 'asc' });
  }, []);

  const loadJSON = useCallback((text, name) => {
    try {
      const data = JSON.parse(text);
      setFileType('json'); setFileName(name); setJsonRaw(text);
      if (Array.isArray(data) && data.length > 0 && typeof data[0] === 'object') {
        const h = [...new Set(data.flatMap(Object.keys))];
        setHeaders(h); setRows(data); setEditedRows(data.map(r => ({ ...r })));
        setViewMode('table');
      } else {
        setHeaders([]); setRows([]); setEditedRows([]); setViewMode('raw');
      }
      setSearch(''); setSort({ col: null, dir: 'asc' });
    } catch {
      addToast('Invalid JSON file', 'error');
    }
  }, [addToast]);

  const handleOpenFile = async () => {
    try {
      const filePath = await open({ filters: [{ name: 'Data', extensions: ['csv', 'json'] }] });
      if (!filePath) return;
      const text = await readTextFile(filePath);
      const name = filePath.split(/[\\/]/).pop();
      if (name.endsWith('.csv')) loadCSV(text, name);
      else loadJSON(text, name);
    } catch { addToast('Could not open file', 'error'); }
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault(); setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target.result;
      if (file.name.endsWith('.csv')) loadCSV(text, file.name);
      else loadJSON(text, file.name);
    };
    reader.readAsText(file);
  }, [loadCSV, loadJSON]);

  const handleCellEdit = (rowIdx, col, value) => {
    setEditedRows(prev => prev.map((r, i) => i === rowIdx ? { ...r, [col]: value } : r));
  };

  const handleSave = async () => {
    try {
      const ext = fileType === 'csv' ? 'csv' : 'json';
      const filePath = await save({
        defaultPath: fileName,
        filters: [{ name: fileType.toUpperCase(), extensions: [ext] }]
      });
      if (!filePath) return;
      let content;
      if (fileType === 'csv') {
        content = Papa.unparse(editedRows);
      } else {
        content = JSON.stringify(editedRows.length ? editedRows : JSON.parse(jsonRaw), null, 2);
      }
      await writeTextFile(filePath, content);
      addToast('Saved!', 'success');
    } catch { addToast('Could not save file', 'error'); }
  };

  const handleExport = () => {
    let content, mime, ext;
    if (fileType === 'csv') { content = Papa.unparse(editedRows); mime = 'text/csv'; ext = 'csv'; }
    else { content = JSON.stringify(editedRows.length ? editedRows : JSON.parse(jsonRaw), null, 2); mime = 'application/json'; ext = 'json'; }
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = fileName || `export.${ext}`; a.click();
    URL.revokeObjectURL(url);
  };

  // Filtering + sorting
  const filtered = editedRows.filter(row =>
    !search || headers.some(h => String(row[h] ?? '').toLowerCase().includes(search.toLowerCase()))
  );
  const sorted = sort.col
    ? [...filtered].sort((a, b) => {
        const av = a[sort.col] ?? ''; const bv = b[sort.col] ?? '';
        return sort.dir === 'asc' ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
      })
    : filtered;

  const toggleSort = (col) => {
    setSort(s => s.col === col ? { col, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { col, dir: 'asc' });
  };

  if (!fileType) {
    return (
      <div className="page-container" style={{ padding: 24, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:'100%' }}>
        <div
          ref={dropRef}
          onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          style={{
            border: `2px dashed ${isDragging ? 'var(--accent-1)' : 'var(--border)'}`,
            borderRadius: 'var(--radius-lg)', padding: '60px 40px',
            textAlign: 'center', transition: 'all 0.2s',
            background: isDragging ? 'rgba(99,102,241,0.05)' : 'var(--bg-elevated)',
          }}>
          <Table2 size={48} style={{ color: 'var(--accent-1)', opacity: 0.7, marginBottom: 16 }} />
          <p style={{ fontSize: 16, fontWeight: 600, margin: '0 0 8px', color: 'var(--text-primary)' }}>
            {t('dvDropHint')}
          </p>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '0 0 20px' }}>
            JSON arrays and CSV tables are shown as editable tables
          </p>
          <button onClick={handleOpenFile} className="btn-primary"
            style={{ padding: '10px 24px', display:'inline-flex', alignItems:'center', gap:8 }}>
            <FolderOpen size={15} /> {t('dvOpen')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%', overflow:'hidden' }}>
      {/* Toolbar */}
      <div style={{
        display:'flex', alignItems:'center', gap:8, flexWrap:'wrap',
        padding:'8px 14px', borderBottom:'1px solid var(--border)',
        background:'var(--bg-elevated)', flexShrink: 0,
      }}>
        <span style={{ fontSize:13, fontWeight:600, color:'var(--text-primary)' }}>
          <Table2 size={13} style={{ display:'inline', verticalAlign:'middle', marginRight:4 }} />
          {fileName}
        </span>
        <span style={{ fontSize:11, color:'var(--text-muted)', background:'var(--bg-card)', padding:'2px 7px', borderRadius:4 }}>
          {sorted.length} {t('dvRows')} · {headers.length} {t('dvCols')}
        </span>

        <div style={{ flex:1 }} />

        {/* Search */}
        <div style={{ position:'relative' }}>
          <Search size={13} style={{ position:'absolute', left:8, top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)' }} />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder={t('dvSearch')}
            style={{
              paddingLeft:28, paddingRight:10, paddingTop:5, paddingBottom:5,
              background:'var(--bg-card)', border:'1px solid var(--border)',
              borderRadius:'var(--radius-sm)', fontSize:12, color:'var(--text-main)',
              outline:'none', width:160,
            }} />
        </div>

        {/* View toggle */}
        {fileType === 'json' && (
          <div style={{ display:'flex', gap:2 }}>
            {[['table','Table',Table2],['raw','Raw',Code2]].map(([id, label, Icon]) => (
              <button key={id} onClick={() => setViewMode(id)}
                style={{
                  padding:'4px 10px', fontSize:12, display:'flex', alignItems:'center', gap:4,
                  border:'1px solid var(--border)', borderRadius:4, cursor:'pointer',
                  background: viewMode === id ? 'var(--accent-1)' : 'var(--bg-card)',
                  color: viewMode === id ? '#fff' : 'var(--text-secondary)',
                }}>
                <Icon size={12} /> {label}
              </button>
            ))}
          </div>
        )}

        <button onClick={handleOpenFile} className="btn-secondary"
          style={{ padding:'5px 10px', fontSize:12, display:'flex', alignItems:'center', gap:4 }}>
          <FolderOpen size={12} /> {t('dvOpen')}
        </button>
        <button onClick={handleSave} className="btn-secondary"
          style={{ padding:'5px 10px', fontSize:12, display:'flex', alignItems:'center', gap:4 }}>
          <Save size={12} /> {t('dvSave')}
        </button>
        <button onClick={handleExport} className="btn-secondary"
          style={{ padding:'5px 10px', fontSize:12, display:'flex', alignItems:'center', gap:4 }}>
          <Download size={12} /> {t('dvExport')}
        </button>
      </div>

      {/* Content */}
      <div style={{ flex:1, overflow:'auto' }}>
        {viewMode === 'raw' ? (
          <pre style={{
            margin:0, padding:20, fontSize:12,
            fontFamily:"'JetBrains Mono', monospace",
            color:'var(--text-main)', whiteSpace:'pre-wrap', wordBreak:'break-word',
          }}>
            {JSON.stringify(JSON.parse(jsonRaw), null, 2)}
          </pre>
        ) : (
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
            <thead>
              <tr>
                <th style={{ ...thStyle, width:40, color:'var(--text-muted)' }}>#</th>
                {headers.map(h => (
                  <th key={h} style={{ ...thStyle, cursor:'pointer', userSelect:'none' }}
                    onClick={() => toggleSort(h)}>
                    <span style={{ display:'flex', alignItems:'center', gap:4 }}>
                      {h}
                      {sort.col === h
                        ? (sort.dir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />)
                        : <ChevronDown size={12} style={{ opacity:0.3 }} />}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((row, ri) => (
                <tr key={ri} style={{ background: ri % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)' }}>
                  <td style={{ ...tdStyle, color:'var(--text-muted)', textAlign:'center', fontSize:11 }}>{ri + 1}</td>
                  {headers.map(h => (
                    <td key={h} style={tdStyle}>
                      <input
                        value={row[h] ?? ''}
                        onChange={e => handleCellEdit(ri, h, e.target.value)}
                        style={{
                          width:'100%', background:'transparent', border:'none', outline:'none',
                          color:'var(--text-main)', fontSize:12, fontFamily:'inherit', padding:0,
                        }}
                        onFocus={e => { e.target.style.background = 'rgba(99,102,241,0.08)'; e.target.style.borderRadius = '3px'; }}
                        onBlur={e => { e.target.style.background = 'transparent'; }}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

const thStyle = {
  padding: '10px 14px', background: 'var(--bg-elevated)',
  borderBottom: '1px solid var(--border)', textAlign: 'left',
  fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)',
  position: 'sticky', top: 0, zIndex: 1,
  whiteSpace: 'nowrap',
};
const tdStyle = {
  padding: '7px 14px', borderBottom: '1px solid rgba(255,255,255,0.04)',
  maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
};
