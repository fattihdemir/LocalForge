import { useAppStore } from '../store';
import {
  Files, BookOpen, BarChart2, Settings2, ChevronRight, ChevronLeft,
  Sun, Moon, Globe
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'fileTools', icon: Files,    labelKey: 'fileTools' },
  { id: 'studyHub',  icon: BookOpen,  labelKey: 'studyHub'  },
  { id: 'analyzer',  icon: BarChart2, labelKey: 'analyzer'  },
];

export default function Sidebar() {
  const {
    activeModule, setActiveModule,
    rightPanelOpen, setRightPanelOpen,
    theme, toggleTheme,
    toggleLanguage, language,
    t
  } = useAppStore();

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <polyline points="13 2 13 9 20 9" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <line x1="9" y1="15" x2="15" y2="15" stroke="white" strokeWidth="2" strokeLinecap="round"/>
          <line x1="12" y1="12" x2="12" y2="18" stroke="white" strokeWidth="2" strokeLinecap="round"/>
        </svg>
      </div>

      {/* Navigation */}
      {NAV_ITEMS.map(({ id, icon: Icon, labelKey }) => (
        <button
          key={id}
          id={`nav-${id}`}
          className={`sidebar-nav-btn ${activeModule === id ? 'active' : ''}`}
          onClick={() => setActiveModule(id)}
          title={t(labelKey)}
        >
          <Icon size={18} />
          <span className="tooltip">{t(labelKey)}</span>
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
          style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-secondary)' }}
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
    </aside>
  );
}
