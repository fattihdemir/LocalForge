import { useState, useEffect, useRef, useCallback } from 'react';
import { useAppStore } from '../../store';
import { marked } from 'marked';
import {
  NotebookText, FilePlus, FolderOpen, Save, FileDown,
  Eye, Code2, Columns2, Bold, Italic, Heading1, Link,
  List, Code, Quote, Minus
} from 'lucide-react';
import { open, save } from '@tauri-apps/plugin-dialog';
import { readTextFile, writeTextFile } from '@tauri-apps/plugin-fs';

// Configure marked
marked.setOptions({ breaks: true, gfm: true });

const INITIAL_MD = `# Welcome to Markdown Editor

Write **bold**, *italic*, or \`inline code\` text.

## Features
- Live preview
- PDF export
- File save & open

> Blockquotes work too!

\`\`\`js
// Code blocks
console.log("Hello, LocalForge!");
\`\`\`
`;

const TOOLBAR = [
  { icon: Bold,    label: 'Bold',        wrap: ['**', '**'],     sample: 'bold text' },
  { icon: Italic,  label: 'Italic',      wrap: ['*', '*'],       sample: 'italic text' },
  { icon: Code,    label: 'Inline Code', wrap: ['`', '`'],       sample: 'code' },
  { icon: Heading1,label: 'Heading',     wrap: ['## ', ''],      sample: 'Heading' },
  { icon: Link,    label: 'Link',        wrap: ['[', '](url)'],  sample: 'link text' },
  { icon: List,    label: 'List item',   wrap: ['- ', ''],       sample: 'item' },
  { icon: Quote,   label: 'Blockquote',  wrap: ['> ', ''],       sample: 'quote' },
  { icon: Minus,   label: 'Divider',     wrap: ['\n---\n', ''],  sample: '' },
];

export default function MarkdownEditor() {
  const { t, addToast } = useAppStore();
  const [markdown, setMarkdown] = useState(INITIAL_MD);
  const [viewMode, setViewMode] = useState('split'); // 'edit' | 'preview' | 'split'
  const [fileName, setFileName] = useState('untitled.md');
  const textareaRef = useRef(null);

  const html = marked.parse(markdown);

  const insertSnippet = useCallback((before, after, sample) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = markdown.slice(start, end) || sample;
    const newText = markdown.slice(0, start) + before + selected + after + markdown.slice(end);
    setMarkdown(newText);
    setTimeout(() => {
      ta.focus();
      ta.selectionStart = start + before.length;
      ta.selectionEnd = start + before.length + selected.length;
    }, 0);
  }, [markdown]);

  const handleNew = () => {
    setMarkdown('# New Document\n\n');
    setFileName('untitled.md');
  };

  const handleOpen = async () => {
    try {
      const filePath = await open({ filters: [{ name: 'Markdown', extensions: ['md', 'txt'] }] });
      if (!filePath) return;
      const content = await readTextFile(filePath);
      setMarkdown(content);
      setFileName(filePath.split(/[\\/]/).pop());
      addToast(`Opened: ${filePath.split(/[\\/]/).pop()}`, 'success');
    } catch (err) {
      addToast('Could not open file', 'error');
    }
  };

  const handleSave = async () => {
    try {
      const filePath = await save({
        defaultPath: fileName,
        filters: [{ name: 'Markdown', extensions: ['md'] }]
      });
      if (!filePath) return;
      await writeTextFile(filePath, markdown);
      setFileName(filePath.split(/[\\/]/).pop());
      addToast('File saved!', 'success');
    } catch (err) {
      addToast('Could not save file', 'error');
    }
  };

  const handleExportPdf = () => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html><html><head>
      <title>${fileName}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
               max-width: 800px; margin: 40px auto; padding: 0 20px;
               color: #1a1a1a; line-height: 1.7; }
        h1,h2,h3 { color: #111; border-bottom: 1px solid #eee; padding-bottom: 8px; }
        code { background: #f4f4f4; padding: 2px 6px; border-radius: 4px; font-size: 0.9em; }
        pre { background: #f4f4f4; padding: 16px; border-radius: 8px; overflow-x: auto; }
        pre code { background: none; padding: 0; }
        blockquote { border-left: 4px solid #ddd; margin: 0; padding-left: 16px; color: #666; }
        img { max-width: 100%; }
        a { color: #6366f1; }
      </style>
      </head><body>${html}</body></html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
  };

  const viewModes = [
    { id: 'edit',    icon: Code2,    label: t('mdEdit') },
    { id: 'split',   icon: Columns2, label: t('mdSplit') },
    { id: 'preview', icon: Eye,      label: t('mdPreview') },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Toolbar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap',
        padding: '8px 12px', borderBottom: '1px solid var(--border)',
        background: 'var(--bg-elevated)', flexShrink: 0,
      }}>
        {/* File actions */}
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginRight: 4 }}>
          <NotebookText size={14} style={{ display:'inline', verticalAlign:'middle', marginRight: 4 }} />
          {fileName}
        </span>
        {[
          { icon: FilePlus, label: t('mdNewDoc'), action: handleNew },
          { icon: FolderOpen, label: t('mdOpenFile'), action: handleOpen },
          { icon: Save, label: t('mdSaveFile'), action: handleSave },
          { icon: FileDown, label: t('mdExportPdf'), action: handleExportPdf },
        ].map(({ icon: Icon, label, action }) => (
          <button key={label} onClick={action} title={label} className="btn-secondary"
            style={{ padding: '5px 10px', display:'flex', alignItems:'center', gap:4, fontSize:12 }}>
            <Icon size={13} /> {label}
          </button>
        ))}

        <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 4px' }} />

        {/* Format buttons */}
        {TOOLBAR.map(({ icon: Icon, label, wrap, sample }) => (
          <button key={label} title={label}
            onClick={() => insertSnippet(wrap[0], wrap[1], sample)}
            style={{ padding: 5, background: 'none', border: '1px solid transparent', borderRadius: 4,
                     cursor: 'pointer', color: 'var(--text-secondary)', transition: 'all 0.15s' }}
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-card)'; e.currentTarget.style.borderColor = 'var(--border)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.borderColor = 'transparent'; }}>
            <Icon size={14} />
          </button>
        ))}

        <div style={{ marginLeft: 'auto', display: 'flex', gap: 2 }}>
          {viewModes.map(({ id, icon: Icon, label }) => (
            <button key={id} title={label} onClick={() => setViewMode(id)}
              style={{
                padding: '5px 10px', display:'flex', alignItems:'center', gap:4, fontSize:12,
                border: '1px solid var(--border)', borderRadius: 4, cursor: 'pointer',
                background: viewMode === id ? 'var(--accent-1)' : 'var(--bg-card)',
                color: viewMode === id ? '#fff' : 'var(--text-secondary)',
                transition: 'all 0.15s',
              }}>
              <Icon size={13} /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* Editor / Preview panes */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Edit pane */}
        {(viewMode === 'edit' || viewMode === 'split') && (
          <textarea
            ref={textareaRef}
            value={markdown}
            onChange={e => setMarkdown(e.target.value)}
            placeholder={t('mdPlaceholder')}
            spellCheck={false}
            style={{
              flex: 1, resize: 'none', border: 'none', outline: 'none',
              padding: '20px 24px', fontFamily: "'JetBrains Mono', monospace",
              fontSize: 13, lineHeight: 1.7, background: 'var(--bg-main)',
              color: 'var(--text-main)', borderRight: viewMode === 'split' ? '1px solid var(--border)' : 'none',
            }}
          />
        )}

        {/* Preview pane */}
        {(viewMode === 'preview' || viewMode === 'split') && (
          <div
            className="md-preview"
            dangerouslySetInnerHTML={{ __html: html }}
            style={{
              flex: 1, overflow: 'auto', padding: '20px 28px',
              background: 'var(--bg-card)', color: 'var(--text-main)',
              fontSize: 14, lineHeight: 1.8,
            }}
          />
        )}
      </div>

      {/* Markdown preview styles injected once */}
      <style>{`
        .md-preview h1,.md-preview h2,.md-preview h3,.md-preview h4 {
          color: var(--text-primary); margin: 1.2em 0 0.5em;
          padding-bottom: 0.3em; border-bottom: 1px solid var(--border);
        }
        .md-preview p { margin: 0.6em 0; }
        .md-preview code {
          background: rgba(99,102,241,0.12); color: var(--accent-3);
          padding: 2px 6px; border-radius: 4px; font-size: 0.88em;
          font-family: 'JetBrains Mono', monospace;
        }
        .md-preview pre {
          background: var(--bg-elevated); padding: 14px 16px;
          border-radius: var(--radius-md); overflow-x: auto;
          border: 1px solid var(--border);
        }
        .md-preview pre code { background: none; padding: 0; color: var(--text-main); }
        .md-preview blockquote {
          border-left: 3px solid var(--accent-1); margin: 0.8em 0;
          padding: 4px 16px; color: var(--text-muted);
          background: rgba(99,102,241,0.05); border-radius: 0 4px 4px 0;
        }
        .md-preview ul,.md-preview ol { padding-left: 1.5em; margin: 0.6em 0; }
        .md-preview li { margin: 0.2em 0; }
        .md-preview a { color: var(--accent-1); text-decoration: underline; }
        .md-preview hr { border: none; border-top: 1px solid var(--border); margin: 1.5em 0; }
        .md-preview table { border-collapse: collapse; width: 100%; margin: 1em 0; }
        .md-preview th,.md-preview td { border: 1px solid var(--border); padding: 6px 12px; }
        .md-preview th { background: var(--bg-elevated); font-weight: 600; }
        .md-preview img { max-width: 100%; border-radius: var(--radius-sm); }
      `}</style>
    </div>
  );
}
