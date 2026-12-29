import { useState } from 'react';
import { FileText, Image, Video } from 'lucide-react';
import { useAppStore } from '../../store';
import PdfTools from './PdfTools';
import ImageTools from './ImageTools';
import VideoTools from './VideoTools';

const TABS = [
  { id: 'pdf',   icon: FileText, labelKey: 'pdfTools'   },
  { id: 'image', icon: Image,    labelKey: 'imageTools'  },
  { id: 'video', icon: Video,    labelKey: 'videoTools'  },
];

export default function FileTools() {
  const [activeTab, setActiveTab] = useState('pdf');
  const { t } = useAppStore();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <div className="page-header">
        <div className="page-header-title">
          <div style={{
            width: 28, height: 28, borderRadius: 8,
            background: 'var(--accent-soft)',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"
                stroke="var(--accent-2)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              <polyline points="13 2 13 9 20 9" stroke="var(--accent-2)" strokeWidth="2.5"
                strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          {t('fileTools')}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ padding: '0 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-panel)' }}>
        <div className="tabs" style={{ marginBottom: 0 }}>
          {TABS.map(({ id, icon: Icon, labelKey }) => (
            <button
              key={id}
              id={`tab-${id}`}
              className={`tab-btn ${activeTab === id ? 'active' : ''}`}
              onClick={() => setActiveTab(id)}
            >
              <Icon size={14} style={{ display: 'inline', marginRight: 5 }} />
              {t(labelKey)}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="page-body">
        {activeTab === 'pdf'   && <PdfTools />}
        {activeTab === 'image' && <ImageTools />}
        {activeTab === 'video' && <VideoTools />}
      </div>
    </div>
  );
}
