import { useState, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Eye, Edit3 } from 'lucide-react';

export default function NoteEditor({ note, onChange }) {
  const [mode, setMode] = useState('edit'); // 'edit' | 'preview'

  const handleChange = useCallback((e) => {
    onChange(e.target.value);
  }, [onChange]);

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', position: 'relative' }}>

      {/* Edit / Preview Toggle */}
      <div style={{
        position: 'absolute', right: 16, top: 12, zIndex: 10,
        display: 'flex', gap: 3,
        background: 'var(--bg-elevated)',
        padding: 3, borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow-sm)',
      }}>
        <button
          className={`btn btn-icon-sm ${mode === 'edit' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setMode('edit')}
          title="Edit (Markdown)"
          style={{ padding: '4px 8px', fontSize: 11, gap: 4, display: 'flex', alignItems: 'center' }}
        >
          <Edit3 size={12} /> Edit
        </button>
        <button
          className={`btn btn-icon-sm ${mode === 'preview' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setMode('preview')}
          title="Preview (Rendered)"
          style={{ padding: '4px 8px', fontSize: 11, gap: 4, display: 'flex', alignItems: 'center' }}
        >
          <Eye size={12} /> Preview
        </button>
      </div>

      {/* Editor */}
      {mode === 'edit' ? (
        <textarea
          id="note-editor-textarea"
          value={note.content}
          onChange={handleChange}
          placeholder={`Start writing in Markdown...

# Heading 1
## Heading 2

**Bold**, *italic*, \`inline code\`

- List item
- Another item

> Blockquote

\`\`\`
code block
\`\`\``}
          style={{
            flex: 1,
            width: '100%',
            background: 'var(--bg-base)',
            border: 'none',
            outline: 'none',
            color: 'var(--text-primary)',
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 13,
            lineHeight: 1.8,
            padding: '16px 20px',
            paddingTop: 52,
            resize: 'none',
            caretColor: 'var(--accent-1)',
          }}
          spellCheck={false}
        />
      ) : (
        <div style={{
          flex: 1,
          padding: '52px 20px 20px',
          overflowY: 'auto',
          background: 'var(--bg-base)',
          color: 'var(--text-primary)',
          lineHeight: 1.7,
          fontSize: 14,
        }}>
          <style>{`
            .md-preview h1, .md-preview h2, .md-preview h3 { color: var(--text-primary); margin: 1em 0 0.5em; }
            .md-preview h1 { font-size: 1.5em; }
            .md-preview h2 { font-size: 1.25em; }
            .md-preview h3 { font-size: 1.1em; }
            .md-preview p  { color: var(--text-secondary); margin: 0.5em 0; }
            .md-preview a  { color: var(--accent-3); }
            .md-preview code { background: var(--bg-elevated); padding: 1px 5px; border-radius: 4px; font-family: 'JetBrains Mono', monospace; font-size: 0.87em; }
            .md-preview pre  { background: var(--bg-elevated); padding: 12px 16px; border-radius: var(--radius-sm); overflow-x: auto; }
            .md-preview pre code { background: none; padding: 0; }
            .md-preview blockquote { border-left: 3px solid var(--accent-1); margin: 0; padding: 4px 12px; color: var(--text-muted); }
            .md-preview ul, .md-preview ol { padding-left: 1.5em; color: var(--text-secondary); }
            .md-preview li { margin: 0.25em 0; }
            .md-preview hr { border: none; border-top: 1px solid var(--border); }
            .md-preview table { width: 100%; border-collapse: collapse; }
            .md-preview th, .md-preview td { border: 1px solid var(--border); padding: 6px 12px; text-align: left; }
            .md-preview th { background: var(--bg-elevated); }
            .md-preview strong { color: var(--text-primary); }
          `}</style>
          <div className="md-preview">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {note.content || '*Start writing to see a preview…*'}
            </ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}
