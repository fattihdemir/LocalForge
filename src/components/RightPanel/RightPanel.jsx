import { useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Bot, Music, ChevronRight, EyeOff, Eye } from 'lucide-react';
import { useAppStore, useAIStore } from '../../store';
import AIChat from './AIChat';
import MediaPlayer from './MediaPlayer';

export default function RightPanel() {
  const { rightPanelOpen, setRightPanelOpen, rightPanelTab, setRightPanelTab, aiPanelVisible, setAiPanelVisible, t } = useAppStore();
  const { setStatus, setModels, setSelectedModel, status } = useAIStore();

  // Poll AI connection every 8 seconds — skip when AI panel is disabled
  useEffect(() => {
    const checkAI = async () => {
      if (!useAppStore.getState().aiPanelVisible) return;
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

  return (
    <aside
      className={`right-panel ${!rightPanelOpen ? 'collapsed' : ''}`}
      style={!rightPanelOpen ? { width: 0, minWidth: 0, borderLeft: 'none' } : undefined}
    >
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

      {/* AI Status Bar + toggle */}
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
          <button
            id="ai-panel-toggle"
            onClick={() => setAiPanelVisible(!aiPanelVisible)}
            title={aiPanelVisible ? "AI'yi kapat (veri tasarrufu)" : "AI'yi aç"}
            style={{
              background: 'none', border: 'none',
              cursor: 'pointer',
              color: aiPanelVisible ? 'var(--text-muted)' : 'var(--accent-1)',
              display: 'flex', alignItems: 'center', padding: 2,
            }}
          >
            {aiPanelVisible ? <EyeOff size={13} /> : <Eye size={13} />}
          </button>
        </div>
      )}

      {/* Content Container */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', position: 'relative' }}>
        {/* AI Tab Content */}
        <div
          style={{
            flex: 1,
            display: rightPanelTab === 'ai' ? 'flex' : 'none',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {aiPanelVisible ? (
            <AIChat />
          ) : (
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              justifyContent: 'center', height: '100%', gap: 12,
              color: 'var(--text-muted)', padding: 24, textAlign: 'center',
            }}>
              <EyeOff size={32} style={{ opacity: 0.35 }} />
              <p style={{ fontSize: 12, lineHeight: 1.5, maxWidth: 200 }}>
                AI paneli kapalı. Veri harcamak istemediğinizde bunu kapalı tutabilirsiniz.
              </p>
              <button
                onClick={() => setAiPanelVisible(true)}
                style={{
                  padding: '6px 14px', fontSize: 12, cursor: 'pointer',
                  background: 'var(--accent-1)', color: '#fff',
                  border: 'none', borderRadius: 'var(--radius-sm)',
                }}
              >
                AI'yı Aç
              </button>
            </div>
          )}
        </div>

        {/* Media Tab Content: always mounted offscreen when rightPanelTab !== 'media' so music continues playing */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            ...(rightPanelTab === 'media'
              ? {}
              : {
                  position: 'absolute',
                  top: -9999,
                  left: -9999,
                  width: '100%',
                  height: '100%',
                  visibility: 'hidden',
                  pointerEvents: 'none',
                }),
          }}
        >
          <MediaPlayer />
        </div>
      </div>
    </aside>
  );
}
