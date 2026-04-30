import { useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Bot, Music, ChevronRight } from 'lucide-react';
import { useAppStore, useAIStore } from '../../store';
import AIChat from './AIChat';
import MediaPlayer from './MediaPlayer';

export default function RightPanel() {
  const { rightPanelOpen, setRightPanelOpen, rightPanelTab, setRightPanelTab, t } = useAppStore();
  const { setStatus, setModels, setSelectedModel, status } = useAIStore();

  // Poll AI connection every 8 seconds
  useEffect(() => {
    const checkAI = async () => {
      if (useAIStore.getState().status === 'offline') setStatus('checking');
      try {
        const models = await invoke('check_ai_connection');
        setStatus('online');
        setModels(models);
        if (models.length > 0) setSelectedModel(models[0]);
      } catch {
        setStatus('offline');
        setModels([]);
      }
    };
    checkAI();
    const interval = setInterval(checkAI, 8000);
    return () => clearInterval(interval);
  }, []);

  if (!rightPanelOpen) return null;

  return (
    <aside className="right-panel">
      {/* Panel Tabs */}
      <div className="right-panel-tabs">
        <button
          id="rp-tab-ai"
          className={`right-panel-tab ${rightPanelTab === 'ai' ? 'active' : ''}`}
          onClick={() => setRightPanelTab('ai')}
        >
          <Bot size={15} />
          <span>{t('aiAssistant')}</span>
        </button>
        <button
          id="rp-tab-media"
          className={`right-panel-tab ${rightPanelTab === 'media' ? 'active' : ''}`}
          onClick={() => setRightPanelTab('media')}
        >
          <Music size={15} />
          <span>{t('media')}</span>
        </button>
        <button
          id="rp-close"
          className="right-panel-tab"
          onClick={() => setRightPanelOpen(false)}
          style={{ flex: 'none', padding: '10px 12px' }}
        >
          <ChevronRight size={15} />
        </button>
      </div>

      {/* AI Status Bar */}
      {rightPanelTab === 'ai' && (
        <div style={{
          padding: '6px 14px',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', gap: 8,
          fontSize: 11, color: 'var(--text-muted)',
          flexShrink: 0,
        }}>
          <span className={`status-dot ${status}`} />
          <span>
            {status === 'online' ? t('connected') :
             status === 'checking' ? t('checking') :
             t('disconnected')}
          </span>
          <span style={{ marginLeft: 'auto' }}>LM Studio</span>
        </div>
      )}

      {/* Content */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {rightPanelTab === 'ai'    && <AIChat />}
        {rightPanelTab === 'media' && <MediaPlayer />}
      </div>
    </aside>
  );
}
