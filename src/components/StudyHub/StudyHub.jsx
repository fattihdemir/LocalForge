import { useEffect, useCallback, useRef, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Plus, Search, Trash2, BookOpen, Timer, AlignLeft } from 'lucide-react';
import { useAppStore, useNotesStore, useTimerStore } from '../../store';
import NoteEditor from './NoteEditor';
import TimerPanel from './TimerPanel';

export default function StudyHub() {
  const { t, addToast } = useAppStore();
  const {
    notes, setNotes, activeNoteId, setActiveNoteId,
    searchQuery, setSearchQuery,
    addNoteLocally, removeNoteLocally, updateNoteLocally, getFilteredNotes,
  } = useNotesStore();
  const [showTimer, setShowTimer] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const saveTimeout = useRef(null);

  // Notes are now loaded globally in App.jsx
  
  const createNote = async () => {
    const now = new Date().toISOString();
    const note = {
      id: crypto.randomUUID(),
      title: t('untitled'),
      content: '',
      created_at: now,
      updated_at: now,
      folder: 'Default',
    };
    addNoteLocally(note);
    try {
      await invoke('save_note', { note });
    } catch (err) {
      addToast(`Failed to save note: ${err}`, 'error');
    }
  };

  const saveNote = useCallback(async (note) => {
    try {
      const updated = { ...note, updated_at: new Date().toISOString() };
      await invoke('save_note', { note: updated });
      updateNoteLocally(updated.id, { updated_at: updated.updated_at });
    } catch (err) {
      addToast(`Failed to save: ${err}`, 'error');
    }
  }, []);

  const handleNoteChange = useCallback((id, changes) => {
    updateNoteLocally(id, changes);
    if (saveTimeout.current) clearTimeout(saveTimeout.current);
    const note = useNotesStore.getState().notes.find(n => n.id === id);
    if (note) {
      saveTimeout.current = setTimeout(() => saveNote({ ...note, ...changes }), 1200);
    }
  }, [saveNote]);

  const deleteNote = async (id) => {
    removeNoteLocally(id);
    try { await invoke('delete_note', { noteId: id }); }
    catch (err) { addToast(`Delete failed: ${err}`, 'error'); }
    setDeleteConfirm(null);
  };

  const filtered = getFilteredNotes();
  const activeNote = notes.find(n => n.id === activeNoteId) || null;

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
      {/* Notes List Panel */}
      <div style={{
        width: 240, flexShrink: 0,
        borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        background: 'var(--bg-panel)',
      }}>
        {/* Header */}
        <div style={{
          padding: '10px 12px',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={12} style={{
              position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
            }} />
            <input
              id="notes-search"
              className="input"
              style={{ paddingLeft: 28, fontSize: 12, height: 30 }}
              placeholder={t('search')}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
          <button id="new-note-btn" className="btn btn-primary btn-icon" onClick={createNote} title={t('newNote')}>
            <Plus size={14} />
          </button>
        </div>

        {/* Notes */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 8 }}>
          {filtered.length === 0 && (
            <div style={{ padding: '32px 16px', textAlign: 'center' }}>
              <BookOpen size={28} style={{ color: 'var(--text-muted)', marginBottom: 10 }} />
              <p className="text-sm text-muted">{t('noNotes')}</p>
              <button className="btn btn-primary btn-sm mt-3" onClick={createNote}>
                <Plus size={12} /> {t('newNote')}
              </button>
            </div>
          )}
          {filtered.map(note => (
            <div
              key={note.id}
              id={`note-${note.id}`}
              className={`note-list-item ${activeNoteId === note.id ? 'active' : ''}`}
              onClick={() => setActiveNoteId(note.id)}
              style={{ position: 'relative' }}
            >
              <div className="note-list-item-title" style={{ paddingRight: 22 }}>{note.title}</div>
              <div className="note-list-item-meta">
                {new Date(note.updated_at).toLocaleDateString()}
              </div>
              <button
                className="btn btn-ghost btn-icon-sm"
                style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', padding: 4 }}
                onClick={e => { e.stopPropagation(); setDeleteConfirm(note.id); }}
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Editor Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Editor Header */}
        <div className="page-header">
          <div className="page-header-title">
            <div style={{
              width: 28, height: 28, borderRadius: 8,
              background: 'linear-gradient(135deg, #10b981, #3b82f6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              marginRight: 10
            }}>
              <BookOpen size={14} color="white" />
            </div>
            {activeNote ? (
              <input
                id="note-title-input"
                value={activeNote.title}
                onChange={e => handleNoteChange(activeNote.id, { title: e.target.value })}
                style={{
                  background: 'transparent', border: 'none', outline: 'none',
                  color: 'var(--text-primary)', fontWeight: 600, fontSize: 15,
                  width: '100%', maxWidth: 400,
                }}
              />
            ) : (
              <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>{t('studyHub')}</span>
            )}
          </div>
          <div className="flex items-center gap-2" style={{ marginRight: !useAppStore.getState().rightPanelOpen ? 40 : 0 }}>
            <button
              id="toggle-timer-btn"
              className={`btn ${showTimer ? 'btn-primary' : 'btn-secondary'} btn-sm`}
              onClick={() => setShowTimer(!showTimer)}
            >
              <Timer size={13} />
              {t('pomodoro')}
            </button>
          </div>
        </div>

        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          {/* Markdown Editor */}
          <div style={{ flex: 1, overflow: 'hidden' }}>
            {activeNote ? (
              <NoteEditor
                note={activeNote}
                onChange={(content) => handleNoteChange(activeNote.id, { content })}
              />
            ) : (
              <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                justifyContent: 'center', height: '100%', gap: 12,
              }}>
                <AlignLeft size={40} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
                <p className="text-muted">{t('startWriting')}</p>
                <button className="btn btn-primary" onClick={createNote}>
                  <Plus size={14} /> {t('newNote')}
                </button>
              </div>
            )}
          </div>

          {/* Timer Panel */}
          {showTimer && (
            <div style={{
              width: 240, borderLeft: '1px solid var(--border)',
              background: 'var(--bg-panel)', flexShrink: 0,
            }}>
              <TimerPanel activeNoteId={activeNoteId} onNoteChange={handleNoteChange} activeNote={activeNote} />
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirm Modal */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{t('deleteNote')}</span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
              This action cannot be undone.
            </p>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDeleteConfirm(null)}>{t('cancel')}</button>
              <button className="btn btn-danger" onClick={() => deleteNote(deleteConfirm)}>{t('delete')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
