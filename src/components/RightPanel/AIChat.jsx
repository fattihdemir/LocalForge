import { useState, useRef, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Send, Trash2, Loader2, Bot, Zap, BookOpen, FileText, X, Sparkles, Highlighter } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAppStore, useAIStore, useNotesStore } from '../../store';

const SYSTEM_PROMPT = `You are LocalForge AI, a helpful local assistant. 
You have access to the user's personal notes and optionally a PDF document. When a user asks about something they wrote or mentions a topic, refer to the provided notes context to give accurate answers.
IMPORTANT: You must always respond in the same language the user uses. If the user speaks Turkish, you must reply in Turkish. If they speak English, reply in English.
Keep your answers concise and relevant to the user's notes if applicable.`;

export default function AIChat() {
  const { t, addToast } = useAppStore();
  const {
    status, models, selectedModel, setSelectedModel,
    messages, addMessage, setLoading, isLoading, clearMessages,
    pdfContext, clearPdfContext,
  } = useAIStore();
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
        const combined = notes.map(n => `--- Note: ${n.title} (Updated: ${n.updated_at}) ---\n${n.content}`).join('\n\n');
        notesContext = "\n\nUSER'S NOTES:\n" + combined;
      }

      // Inject PDF context if available — no artificial limit, model handles its own context window
      let pdfContextStr = '';
      if (pdfContext?.text) {
        pdfContextStr = `\n\n--- PDF DOCUMENT: "${pdfContext.fileName}" ---\n${pdfContext.text}\n--- END OF PDF ---`;
      }

      const systemContent = SYSTEM_PROMPT + notesContext + pdfContextStr;

      const history = [
        { role: 'system', content: systemContent },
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

  const explainSelection = () => {
    const selection = window.getSelection().toString().trim();
    if (!selection) {
      addToast(useAppStore.getState().language === 'tr' ? 'Lütfen önce özetlenecek veya açıklanacak metni seçin.' : 'Please select some text first.', 'warning');
      return;
    }
    const isTurkish = useAppStore.getState().language === 'tr';
    const prompt = isTurkish
      ? `Lütfen bu seçilen metni açıkla ve detaylandır:\n\n---\n${selection}\n---`
      : `Please explain and elaborate on this selected text:\n\n---\n${selection}\n---`;
    sendMessage(prompt, true);
  };

  const summarizeSelection = () => {
    const selection = window.getSelection().toString().trim();
    if (!selection) {
      addToast(useAppStore.getState().language === 'tr' ? 'Lütfen önce özetlenecek veya açıklanacak metni seçin.' : 'Please select some text first.', 'warning');
      return;
    }
    const isTurkish = useAppStore.getState().language === 'tr';
    const prompt = isTurkish
      ? `Lütfen bu seçilen metni özetle:\n\n---\n${selection}\n---`
      : `Please summarize this selected text:\n\n---\n${selection}\n---`;
    sendMessage(prompt, true);
  };

  const runChunkedSummarization = async (text, sourceName) => {
    const isTurkish = useAppStore.getState().language === 'tr';
    const limit = 4000;
    const chunks = [];
    
    const paragraphs = text.split('\n');
    let currentChunk = '';
    
    for (const para of paragraphs) {
      if (para.length > limit) {
        if (currentChunk.trim()) {
          chunks.push(currentChunk.trim());
          currentChunk = '';
        }
        let remaining = para;
        while (remaining.length > limit) {
          chunks.push(remaining.substring(0, limit));
          remaining = remaining.substring(limit);
        }
        currentChunk = remaining;
      } else if ((currentChunk + '\n' + para).length > limit) {
        if (currentChunk.trim()) {
          chunks.push(currentChunk.trim());
        }
        currentChunk = para;
      } else {
        currentChunk += (currentChunk ? '\n' : '') + para;
      }
    }
    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim());
    }

    if (chunks.length === 0) {
      addToast(isTurkish ? 'Metin içeriği bulunamadı.' : 'No text content found.', 'error');
      return;
    }

    if (chunks.length === 1) {
      setLoading(true);
      const prompt = isTurkish
        ? `Lütfen bu metnin/belgenin özetini çıkar:\n\n---\n${text}\n---`
        : `Please summarize this text/document:\n\n---\n${text}\n---`;
      
      addMessage({ role: 'user', content: isTurkish ? `"${sourceName}" özetleniyor...` : `Summarizing "${sourceName}"...` });
      
      try {
        const systemContent = SYSTEM_PROMPT;
        const history = [
          { role: 'system', content: systemContent },
          ...useAIStore.getState().messages,
          { role: 'user', content: prompt }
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
      return;
    }

    addMessage({
      role: 'user',
      content: isTurkish 
        ? `"${sourceName}" için parça parça özet çıkartılıyor (${chunks.length} bölüm)...`
        : `Generating chunked summary for "${sourceName}" (${chunks.length} parts)...`
    });
    setLoading(true);

    addMessage({
      role: 'assistant',
      content: isTurkish ? `Özetleme işlemi başlatılıyor...` : `Starting summarization...`
    });

    const updateAssistantMessage = (content) => {
      const msgs = useAIStore.getState().messages;
      useAIStore.setState({
        messages: msgs.map((m, idx) => idx === msgs.length - 1 ? { ...m, content } : m)
      });
    };

    try {
      const partialSummaries = [];
      for (let i = 0; i < chunks.length; i++) {
        updateAssistantMessage(isTurkish 
          ? `Bölüm ${i + 1}/${chunks.length} özetleniyor, lütfen bekleyin...\n\n(Bu işlem biraz zaman alabilir.)`
          : `Summarizing part ${i + 1}/${chunks.length}, please wait...\n\n(This might take a moment.)`
        );
        
        const chunkPrompt = isTurkish
          ? `Bu, büyük bir belgenin ${i + 1}. parçasıdır. Lütfen bu parçayı özetle:\n\n---\n${chunks[i]}\n---`
          : `This is part ${i + 1} of a larger document. Please summarize this part:\n\n---\n${chunks[i]}\n---`;

        const reply = await invoke('send_ai_message', {
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: chunkPrompt }
          ],
          model: selectedModel || 'local-model',
        });
        
        partialSummaries.push(reply);
      }

      updateAssistantMessage(isTurkish 
        ? `Tüm bölümlerin özetleri birleştiriliyor...`
        : `Combining summaries from all parts...`
      );

      const combinePrompt = isTurkish
        ? `Aşağıda, büyük bir belgenin farklı bölümlerinin özetleri yer almaktadır. Lütfen bu kısmi özetleri birleştirerek akıcı, anlaşılır ve tek bir ana özet oluştur:\n\n${partialSummaries.map((s, idx) => `[Bölüm ${idx + 1} Özeti]:\n${s}`).join('\n\n')}`
        : `Below are summaries of different sections of a larger document. Please synthesize them into a single, cohesive, and clear final summary:\n\n${partialSummaries.map((s, idx) => `[Summary of Part ${idx + 1}]:\n${s}`).join('\n\n')}`;

      const finalReply = await invoke('send_ai_message', {
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: combinePrompt }
        ],
        model: selectedModel || 'local-model',
      });

      updateAssistantMessage(finalReply);
    } catch (err) {
      updateAssistantMessage(isTurkish ? `⚠️ Hata oluştu: ${err}` : `⚠️ Error: ${err}`);
    } finally {
      setLoading(false);
    }
  };

  const summarizeNote = () => {
    const note = getActiveNote();
    if (!note?.content) { addToast('Open a note with content first', 'error'); return; }
    runChunkedSummarization(note.content, note.title);
  };

  const makeFlashcards = () => {
    const note = getActiveNote();
    if (!note?.content) { addToast('Open a note with content first', 'error'); return; }
    sendMessage(`Generate 5-8 flashcard pairs (Q: / A:) from this note content:\n\n---\n${note.content}\n---`, true);
  };

  const summarizePdf = () => {
    if (!pdfContext?.text) { addToast('Load a PDF first from PDF Tools', 'error'); return; }
    runChunkedSummarization(pdfContext.text, pdfContext.fileName);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>

      {/* PDF Context Banner */}
      {pdfContext && (
        <div style={{
          padding: '6px 12px',
          background: 'rgba(99,102,241,0.1)',
          borderBottom: '1px solid rgba(99,102,241,0.25)',
          display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0,
        }}>
          <FileText size={12} style={{ color: 'var(--accent-3)', flexShrink: 0 }} />
          <span style={{ fontSize: 11, color: 'var(--accent-3)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            PDF: <strong>{pdfContext.fileName}</strong>
          </span>
          <button
            className="btn btn-ghost btn-icon-sm"
            onClick={clearPdfContext}
            title="Remove PDF context"
          >
            <X size={11} />
          </button>
        </div>
      )}

      {/* Quick Actions */}
      <div style={{
        padding: '8px 12px',
        borderBottom: '1px solid var(--border)',
        display: 'flex', gap: 4, flexShrink: 0, flexWrap: 'wrap',
      }}>
        <button id="ai-summarize-btn" className="btn btn-secondary btn-sm" onClick={summarizeNote}>
          <BookOpen size={11} /> {t('summarizeNote')}
        </button>
        <button id="ai-explain-sel-btn" className="btn btn-secondary btn-sm" onClick={explainSelection}>
          <Sparkles size={11} /> {t('explainSelection')}
        </button>
        <button id="ai-summarize-sel-btn" className="btn btn-secondary btn-sm" onClick={summarizeSelection}>
          <Highlighter size={11} /> {t('summarizeSelection')}
        </button>
        <button id="ai-flashcards-btn" className="btn btn-secondary btn-sm" onClick={makeFlashcards}>
          <Zap size={11} /> {t('generateFlashcards')}
        </button>
        {pdfContext && (
          <button id="ai-summarize-pdf-btn" className="btn btn-secondary btn-sm" onClick={summarizePdf}
            style={{ borderColor: 'rgba(99,102,241,0.4)', color: 'var(--accent-3)' }}>
            <FileText size={11} /> {t('summarizePdf')}
          </button>
        )}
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
            {pdfContext && (
              <div style={{
                marginTop: 12, padding: '8px 14px',
                background: 'rgba(99,102,241,0.08)',
                border: '1px solid rgba(99,102,241,0.2)',
                borderRadius: 10, fontSize: 11, color: 'var(--accent-3)',
              }}>
                📄 PDF loaded: <strong>{pdfContext.fileName}</strong> — ask anything about it!
              </div>
            )}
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
