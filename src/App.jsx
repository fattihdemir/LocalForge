import { useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { useAppStore, useTimerStore, useNotesStore } from './store';
import Sidebar from './components/Sidebar';
import FileTools from './components/FileTools/FileTools';
import StudyHub from './components/StudyHub/StudyHub';
import Analyzer from './components/Analyzer/Analyzer';
import QrGenerator from './components/QrTools/QrGenerator';
import Translator from './components/Translator/Translator';
import MarkdownEditor from './components/MarkdownEditor/MarkdownEditor';
import TextEncryptor from './components/TextEncryptor/TextEncryptor';
import DataViewer from './components/DataViewer/DataViewer';
import ScreenshotTool from './components/ScreenshotTool/ScreenshotTool';
import ExtensionChanger from './components/ExtensionChanger/ExtensionChanger';
import RightPanel from './components/RightPanel/RightPanel';
import Toast from './components/ui/Toast';

export default function App() {
  const { activeModule, rightPanelOpen, theme } = useAppStore();

  // Apply theme to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Global Timer Tick and Initial Data Load
  useEffect(() => {
    const interval = setInterval(() => {
      useTimerStore.getState().tick();
    }, 1000);

    // Load notes on mount for global availability
    invoke('load_notes')
      .then(useNotesStore.getState().setNotes)
      .catch(err => console.error('Failed to load notes:', err));

    // Check for updates
    const checkForUpdates = async () => {
      try {
        const { check } = await import('@tauri-apps/plugin-updater');
        const update = await check();
        if (update) {
          useAppStore.getState().addToast(
            `Yeni sürüm mevcut: v${update.version}`,
            'info',
            {
              duration: 0,
              actionLabel: 'Güncelle',
              onAction: async () => {
                useAppStore.getState().addToast('Güncelleme indiriliyor, lütfen bekleyin...', 'info');
                try {
                  await update.downloadAndInstall();
                } catch (installErr) {
                  console.error('Update install error:', installErr);
                  useAppStore.getState().addToast(`Güncelleme yüklenemedi: ${installErr}`, 'error');
                }
              },
            }
          );
        }
      } catch (err) {
        console.error('Updater error:', err);
      }
    };
    checkForUpdates();

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-content" style={{ position: 'relative' }}>
        {/* Global Right Panel Toggle (when closed) */}
        {!rightPanelOpen && (
          <button
            onClick={() => useAppStore.getState().setRightPanelOpen(true)}
            style={{
              position: 'absolute', top: 10, right: 12, zIndex: 50,
              padding: 7, background: 'var(--bg-panel)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--text-secondary)'
            }}
            title="Paneli göster"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
          </button>
        )}

        {activeModule === 'fileTools'   && <FileTools />}
        {activeModule === 'studyHub'    && <StudyHub />}
        {activeModule === 'analyzer'    && <Analyzer />}
        {activeModule === 'qrGenerator' && <QrGenerator />}
        {activeModule === 'translator'       && <Translator />}
        {activeModule === 'markdownEditor'   && <MarkdownEditor />}
        {activeModule === 'textEncryptor'    && <TextEncryptor />}
        {activeModule === 'dataViewer'       && <DataViewer />}
        {activeModule === 'screenshotTool'   && <ScreenshotTool />}
        {activeModule === 'extensionChanger' && <ExtensionChanger />}
      </div>
      <RightPanel />
      <Toast />
    </div>
  );
}
