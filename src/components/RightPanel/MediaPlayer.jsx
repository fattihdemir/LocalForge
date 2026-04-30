import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Music2, Video, Globe, Search, Loader2 } from 'lucide-react';
import { useAppStore } from '../../store';

export default function MediaPlayer() {
  const { t } = useAppStore();
  
  const SOURCES = [
    { id: 'lofi',     label: 'Lofi Girl', icon: Music2, url: 'https://www.youtube.com/embed/jfKfPfyJRdk?autoplay=1' },
    { id: 'chillhop', label: 'Chillhop',  icon: Video,  url: 'https://www.youtube.com/embed/5yx6BWlEVcY?autoplay=1' },
    { id: 'custom',   label: 'Arama / Link', icon: Search, url: null },
  ];

  const [source, setSource] = useState('lofi');
  const [searchInput, setSearchInput] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [activeVideoId, setActiveVideoId] = useState(null);

  const active = SOURCES.find(s => s.id === source);
  
  let iframeUrl = source === 'custom' ? null : active?.url;
  
  if (source === 'custom') {
    if (activeVideoId) {
      iframeUrl = `https://www.youtube.com/embed/${activeVideoId}?autoplay=1`;
    } else if (searchInput.includes('youtube.com/') || searchInput.includes('youtu.be/')) {
      let tempUrl = searchInput;
      if (tempUrl.includes('watch?v=')) {
        tempUrl = tempUrl.replace('watch?v=', 'embed/');
      } else if (tempUrl.includes('youtu.be/')) {
        tempUrl = tempUrl.replace('youtu.be/', 'youtube.com/embed/');
      }
      iframeUrl = tempUrl;
    }
  }

  const handleKeyDown = async (e) => {
    if (e.key === 'Enter') {
      if (!searchInput.trim()) return;
      if (searchInput.includes('youtube.com') || searchInput.includes('youtu.be')) {
        setActiveVideoId(null);
        return; 
      }

      setIsSearching(true);
      setSearchResults([]);
      setActiveVideoId(null);
      try {
        const results = await invoke('search_youtube', { query: searchInput });
        setSearchResults(results);
      } catch (err) {
        console.error("YouTube search error:", err);
      } finally {
        setIsSearching(false);
      }
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Source Selector */}
      <div style={{
        padding: '8px 12px',
        borderBottom: '1px solid var(--border)',
        display: 'flex', gap: 4, flexShrink: 0,
      }}>
        {SOURCES.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            id={`media-src-${id}`}
            onClick={() => { setSource(id); setActiveVideoId(null); }}
            style={{
              flex: 1, padding: '5px 4px',
              border: `1px solid ${source === id ? 'var(--accent-1)' : 'var(--border)'}`,
              borderRadius: 'var(--radius-sm)',
              background: source === id ? 'rgba(99,102,241,0.15)' : 'transparent',
              color: source === id ? 'var(--accent-3)' : 'var(--text-muted)',
              cursor: 'pointer', fontSize: 10, fontWeight: 600,
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
            }}
          >
            <Icon size={12} />
            {label}
          </button>
        ))}
      </div>

      {/* Custom URL / Search input */}
      {source === 'custom' && (
        <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
          <input
            id="media-custom-url"
            className="input"
            style={{ fontSize: 12 }}
            placeholder="Arama yap veya YouTube linki gir (Enter'a bas)"
            value={searchInput}
            onChange={e => { setSearchInput(e.target.value); }}
            onKeyDown={handleKeyDown}
          />
        </div>
      )}

      {/* iframe or Search Results */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {source === 'custom' && !iframeUrl && (
          <div style={{ flex: 1, overflowY: 'auto', padding: 8 }}>
            {isSearching ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: 20 }}>
                <Loader2 size={24} className="spin" style={{ color: 'var(--accent-1)' }} />
              </div>
            ) : searchResults.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {searchResults.map(video => (
                  <div 
                    key={video.id} 
                    onClick={() => setActiveVideoId(video.id)}
                    style={{ 
                      display: 'flex', gap: 10, cursor: 'pointer', padding: 6, 
                      borderRadius: 8, background: 'var(--bg-elevated)', border: '1px solid var(--border)' 
                    }}
                  >
                    <img src={video.thumb} alt={video.title} style={{ width: 80, height: 45, objectFit: 'cover', borderRadius: 4 }} />
                    <div style={{ fontSize: 12, fontWeight: 500, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {video.title}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                <Search size={32} style={{ color: 'var(--text-muted)', marginBottom: 12, opacity: 0.5 }} />
                <p style={{ color: 'var(--text-muted)', fontSize: 12, textAlign: 'center' }}>
                  Arama yapmak için kelime yazıp Enter'a bas.<br/>veya doğrudan YouTube linki yapıştır.
                </p>
              </div>
            )}
          </div>
        )}

        {iframeUrl && (
          <iframe
            id="media-iframe"
            src={iframeUrl}
            style={{ width: '100%', height: '100%', border: 'none' }}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        )}
      </div>
    </div>
  );
}
