import { useState } from 'react';
import logoSvg from '../assets/logo.svg';
import { useAppStore } from '../store';
import {
  Files, BookOpen, BarChart2, Sun, Moon, QrCode, Languages, Pin,
  NotebookText, Lock, Table2, Camera, FileSymlink
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'fileTools',        icon: Files,        labelKey: 'fileTools'        },
  { id: 'studyHub',         icon: BookOpen,     labelKey: 'studyHub'         },
  { id: 'analyzer',         icon: BarChart2,    labelKey: 'analyzer'         },
  { id: 'qrGenerator',      icon: QrCode,       labelKey: 'qrGenerator'      },
  { id: 'translator',       icon: Languages,    labelKey: 'translator'       },
  { id: 'markdownEditor',   icon: NotebookText, labelKey: 'markdownEditor'   },
  { id: 'textEncryptor',    icon: Lock,         labelKey: 'textEncryptor'    },
  { id: 'dataViewer',       icon: Table2,       labelKey: 'dataViewer'       },
  { id: 'screenshotTool',   icon: Camera,       labelKey: 'screenshotTool'   },
  { id: 'extensionChanger', icon: FileSymlink,  labelKey: 'extensionChanger' },
];

export default function Sidebar() {
  const {
    activeModule, setActiveModule,
    defaultModule, setDefaultModule,
    theme, toggleTheme,
    toggleLanguage, language,
    t
  } = useAppStore();

  const [contextMenu, setContextMenu] = useState(null); // { id, x, y }

  const handleContextMenu = (e, id) => {
    e.preventDefault();
    setContextMenu({ id, x: e.clientX, y: e.clientY });
  };

  const handleSetDefault = (id) => {
    setDefaultModule(id);
    setContextMenu(null);
  };

  return (
    <aside className="sidebar" onClick={() => contextMenu && setContextMenu(null)}>
      {/* Logo */}
      <div className="sidebar-logo" style={{ padding: 4, background: 'none', boxShadow: 'none' }}>
        <img
          src={logoSvg}
          alt="LocalForge"
          style={{ width: 28, height: 28, borderRadius: '6px' }}
        />
      </div>

      {/* Navigation */}
      {NAV_ITEMS.map(({ id, icon: Icon, labelKey }) => (
        <button
          key={id}
          id={`nav-${id}`}
          className={`sidebar-nav-btn ${activeModule === id ? 'active' : ''}`}
          onClick={() => setActiveModule(id)}
          onContextMenu={(e) => handleContextMenu(e, id)}
          title={t(labelKey)}
          style={{ position: 'relative' }}
        >
          <Icon size={18} />
          {defaultModule === id && (
            <span style={{
              position: 'absolute', top: 2, right: 2,
              width: 5, height: 5, borderRadius: '50%',
              background: 'var(--accent-1)',
            }} title="Varsayılan sekme" />
          )}
          <span className="tooltip">{t(labelKey)}{defaultModule === id ? ' (Varsayılan)' : ''}</span>
        </button>
      ))}

      <div className="sidebar-divider" />

      {/* Bottom actions */}
      <div className="sidebar-bottom">
        {/* Language toggle */}
        <button
          id="toggle-language"
          className="sidebar-nav-btn"
          onClick={toggleLanguage}
          title={language === 'en' ? 'Switch to Turkish' : 'Switch to English'}
        >
          <span style={{ fontSize: 11, fontWeight: 700 }}>{language.toUpperCase()}</span>
          <span className="tooltip">{language === 'en' ? 'Türkçe' : 'English'}</span>
        </button>

        {/* Theme toggle */}
        <button
          id="toggle-theme"
          className="sidebar-nav-btn"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          <span className="tooltip">{theme === 'dark' ? t('light') : t('dark')}</span>
        </button>
      </div>

      {/* Context menu for setting default tab */}
      {contextMenu && (
        <div
          style={{
            position: 'fixed',
            top: contextMenu.y,
            left: contextMenu.x,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
            boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
            zIndex: 9999,
            padding: '4px 0',
            minWidth: 180,
          }}
        >
          <button
            onClick={() => handleSetDefault(contextMenu.id)}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              width: '100%', padding: '8px 14px',
              background: 'none', border: 'none',
              color: 'var(--text-primary)', cursor: 'pointer',
              fontSize: 12, textAlign: 'left',
            }}
          >
            <Pin size={13} />
            {defaultModule === contextMenu.id
              ? 'Zaten varsayılan sekme'
              : 'Varsayılan sekme yap'}
          </button>
        </div>
      )}
    </aside>
  );
}
