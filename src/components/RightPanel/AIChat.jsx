import { useState, useRef, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Send, Trash2, Loader2, Bot, Zap, BookOpen, FileText } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAppStore, useAIStore, useNotesStore } from '../../store';

const SYSTEM_PROMPT = `You are LocalForge AI, a helpful local assistant. 
You have access to the user's personal notes. When a user asks about something they wrote or mentions a topic, refer to the provided notes context to give accurate answers.
IMPORTANT: You must always respond in the same language the user uses. If the user speaks Turkish, you must reply in Turkish. If they speak English, reply in English.
Keep your answers concise and relevant to the user's notes if applicable.`;

export default function AIChat() {
  const { t, addToast } = useAppStore();
  const { status, models, selectedModel, setSelectedModel, messages, addMessage, setLoading, isLoading, clearMessages } = useAIStore();
  const { notes, getActiveNote } = useNotesStore();
  const [input, setInput] = useState('');
  const [selectedContextNote, setSelectedContextNote] = useState('all');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text, isInternal = false) => {
    const content = text || input.trim();
    if (!content) return;
    if (status !== 'online') {
      addToast('LM Studio is not connected. Start the server at localhost:1234', 'error');
      return;
    }

    if (!isInternal) setInput('');
    addMessage({ role: 'user', content });
    setLoading(true);

    try {
      // Build notes context based on selection
      let notesContext = "\n\n(The user has no notes yet.)";
      if (selectedContextNote !== 'all') {
        const specificNote = notes.find(n => n.id === selectedContextNote);
        if (specificNote) {
          notesContext = `\n\nUSER'S SELECTED NOTE FOR CONTEXT:\n--- Note: ${specificNote.title} (Updated: ${specificNote.updated_at}) ---\n${specificNote.content}`;
        }
      } else if (notes.length > 0) {
        // Build notes context (limit to ~4000 characters to prevent context overflow)
        let combined = notes.map(n => `--- Note: ${n.title} (Updated: ${n.updated_at}) ---\n${n.content}`).join('\n\n');
        if (combined.length > 4000) {
          combined = combined.substring(0, 4000) + "\n...[Content truncated due to length limits]";
        }
        notesContext = "\n\nUSER'S NOTES:\n" + combined;
      }

      const history = [
        { role: 'system', content: SYSTEM_PROMPT + notesContext },
        ...useAIStore.getState().messages,
        { role: 'user', content },
      ];
      const reply = await invoke('send_ai_message', {
        messages: history,
        model: selectedModel || 'local-model',
      });
      addMessage({ role: 'assistant', content: reply });
    } catch (err) {
      addMessage({ role: 'assistant', content: `⚠️ Error: ${err}` });
    } finally {
      setLoading(false);
    }
  };

  const summarizeNote = () => {
    const note = getActiveNote();
    if (!note?.content) { addToast('Open a note with content first', 'error'); return; }
    sendMessage(`Please summarize this note concisely:\n\n---\n${note.content}\n---`, true);
  };

  const makeFlashcards = () => {
    const note = getActiveNote();
    if (!note?.content) { addToast('Open a note with content first', 'error'); return; }
    sendMessage(`Generate 5-8 flashcard pairs (Q: / A:) from this note content:\n\n---\n${note.content}\n---`, true);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Quick Actions */}
      <div style={{
        padding: '8px 12px',
        borderBottom: '1px solid var(--border)',
        display: 'flex', gap: 4, flexShrink: 0, flexWrap: 'wrap',
      }}>
        <button id="ai-summarize-btn" className="btn btn-secondary btn-sm" onClick={summarizeNote}>
          <BookOpen size={11} /> {t('summarizeNote')}
        </button>
        <button id="ai-flashcards-btn" className="btn btn-secondary btn-sm" onClick={makeFlashcards}>
          <Zap size={11} /> {t('generateFlashcards')}
        </button>
        {messages.length > 0 && (
          <button id="ai-clear-btn" className="btn btn-ghost btn-sm" onClick={clearMessages} style={{ marginLeft: 'auto' }}>
            <Trash2 size={11} /> {t('clearChat')}
          </button>
        )}
      </div>

      {/* Model & Context Selectors */}
      <div style={{ padding: '6px 12px', borderBottom: '1px solid var(--border)', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        {models.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bot size={12} style={{ color: 'var(--text-muted)' }} />
            <select
              className="input"
              style={{ fontSize: 11, height: 26, padding: '2px 8px', flex: 1 }}
              value={selectedModel}
              onChange={e => setSelectedModel(e.target.value)}
            >
              {models.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <BookOpen size={12} style={{ color: 'var(--text-muted)' }} />
          <select
            className="input"
            style={{ fontSize: 11, height: 26, padding: '2px 8px', flex: 1 }}
            value={selectedContextNote}
            onChange={e => setSelectedContextNote(e.target.value)}
          >
            <option value="all">{useAppStore.getState().language === 'tr' ? 'Tüm Notlar (Kısmi)' : 'All Notes (Limited)'}</option>
            {notes.map(n => <option key={n.id} value={n.id}>{n.title}</option>)}
          </select>
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px' }}>
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', padding: '32px 12px' }}>
            <Bot size={32} style={{ color: 'var(--text-muted)', marginBottom: 10 }} />
            <p className="text-sm text-muted">
              {status !== 'offline'
                ? t('askAnything')
                : 'Start LM Studio at localhost:1234 to use AI features'}
            </p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`chat-message ${msg.role}`}>
            <div className={`chat-bubble ${msg.role}`}>
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {msg.content}
              </ReactMarkdown>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="chat-message assistant">
            <div className="chat-bubble assistant" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <Loader2 size={13} className="spin" style={{ color: 'var(--accent-3)' }} />
              <span style={{ color: 'var(--text-muted)' }}>Thinking...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div style={{
        padding: '10px 12px',
        borderTop: '1px solid var(--border)',
        display: 'flex', gap: 8, flexShrink: 0,
      }}>
        <textarea
          id="ai-input"
          ref={inputRef}
          className="input"
          placeholder={status === 'offline' ? 'LM Studio offline...' : t('sendMessage')}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={status === 'offline' || isLoading}
          rows={2}
          style={{ fontSize: 12, resize: 'none', lineHeight: 1.5, flex: 1 }}
        />
        <button
          id="ai-send-btn"
          className="btn btn-primary btn-icon"
          onClick={() => sendMessage()}
          disabled={!input.trim() || status === 'offline' || isLoading}
          style={{ alignSelf: 'flex-end', flexShrink: 0 }}
        >
          {isLoading ? <Loader2 size={14} className="spin" /> : <Send size={14} />}
        </button>
      </div>
    </div>
  );
}
