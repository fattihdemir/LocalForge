import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Search, Loader2, ExternalLink, ArrowLeft, Play, ListMusic, X } from 'lucide-react';
import { useAppStore } from '../../store';

// Helper to parse any YouTube URL (video, playlist, or mixed)
function parseYouTubeUrl(input) {
  if (!input || typeof input !== 'string') return null;
  const str = input.trim();

  // Extract list param and video id
  const playlistMatch = str.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  const videoMatch = str.match(/(?:watch\?v=|youtu\.be\/|embed\/|v\/)([a-zA-Z0-9_-]{11})/);

  const playlistId = playlistMatch ? playlistMatch[1] : null;
  const videoId = videoMatch ? videoMatch[1] : null;

  if (playlistId) {
    if (videoId) {
      return {
        embedUrl: `https://www.youtube.com/embed/${videoId}?list=${playlistId}&autoplay=1`,
        rawUrl: str.startsWith('http') ? str : `https://www.youtube.com/watch?v=${videoId}&list=${playlistId}`,
        isPlaylist: true,
      };
    } else {
      return {
        embedUrl: `https://www.youtube.com/embed/videoseries?list=${playlistId}&autoplay=1`,
        rawUrl: str.startsWith('http') ? str : `https://www.youtube.com/playlist?list=${playlistId}`,
        isPlaylist: true,
      };
    }
  }

  if (videoId) {
    return {
      embedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1`,
      rawUrl: str.startsWith('http') ? str : `https://www.youtube.com/watch?v=${videoId}`,
      isPlaylist: false,
    };
  }

  // Pre-formatted embed or custom stream URL
  if (str.startsWith('http://') || str.startsWith('https://')) {
    return {
      embedUrl: str,
      rawUrl: str,
      isPlaylist: false,
    };
  }

  return null;
}

const SHORTCUTS = [
  {
    id: 'lofi-girl',
    label: '☕ Lofi',
    embedUrl: 'https://www.youtube.com/embed/jfKfPfyJRdk?autoplay=1',
    rawUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
  },
  {
    id: 'sc1',
    label: '☁️ Lofi 1',
    embedUrl: 'https://www.youtube.com/embed/JCKBaJDRMw4?autoplay=1',
    rawUrl: 'https://www.youtube.com/watch?v=JCKBaJDRMw4',
  },
  {
    id: 'sc2',
    label: '🌙 Lofi 2',
    embedUrl: 'https://www.youtube.com/embed/NH8uI4EJ0bo?autoplay=1',
    rawUrl: 'https://www.youtube.com/watch?v=NH8uI4EJ0bo',
  },
  {
    id: 'sc3',
    label: '🌿 Chill',
    embedUrl: 'https://www.youtube.com/embed/53gNFOqDFcE?autoplay=1',
    rawUrl: 'https://www.youtube.com/watch?v=53gNFOqDFcE',
  },
  {
    id: 'sc4',
    label: '🔀 Radio',
    embedUrl: 'https://www.youtube.com/embed/n61ULEU7CO0?list=RDn61ULEU7CO0&autoplay=1',
    rawUrl: 'https://www.youtube.com/watch?v=n61ULEU7CO0&list=RDn61ULEU7CO0&start_radio=1',
  },
];

export default function MediaPlayer() {
  const { t } = useAppStore();

  const [activeMedia, setActiveMedia] = useState({
    embedUrl: SHORTCUTS[0].embedUrl,
    rawUrl: SHORTCUTS[0].rawUrl,
    title: SHORTCUTS[0].label,
  });
  const [showSearch, setShowSearch] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearchOrPlay = async () => {
    if (!searchInput.trim()) return;

    // Check if input is a YouTube URL
    const parsed = parseYouTubeUrl(searchInput);
    if (parsed) {
      setActiveMedia({
        ...parsed,
        title: 'Özel Video / Liste',
      });
      setSearchResults([]);
      return;
    }

    // Otherwise perform YouTube search
    setIsSearching(true);
    setSearchResults([]);
    try {
      const results = await invoke('search_youtube', { query: searchInput });
      setSearchResults(results);
    } catch (err) {
      console.error("YouTube search error:", err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSearchOrPlay();
    }
  };

  const handleSelectResult = (item) => {
    let parsed;
    if (item.is_playlist) {
      parsed = {
        embedUrl: `https://www.youtube.com/embed/videoseries?list=${item.id}&autoplay=1`,
        rawUrl: `https://www.youtube.com/playlist?list=${item.id}`,
        title: item.title,
        isPlaylist: true,
      };
    } else {
      parsed = {
        embedUrl: `https://www.youtube.com/embed/${item.id}?autoplay=1`,
        rawUrl: `https://www.youtube.com/watch?v=${item.id}`,
        title: item.title,
        isPlaylist: false,
      };
    }
    setActiveMedia(parsed);
    setSearchResults([]);
  };

  const openInBrowser = async (url) => {
    if (!url) return;
    try {
      const opener = await import('@tauri-apps/plugin-opener');
      await opener.open(url);
    } catch {
      window.open(url, '_blank');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Quick-access Shortcuts Strip */}
      <div style={{
        padding: '6px 10px',
        borderBottom: '1px solid var(--border)',
        display: 'flex', gap: 4, flexShrink: 0,
        alignItems: 'center',
      }}>
        {SHORTCUTS.map((sc) => {
          const isActive = activeMedia?.embedUrl === sc.embedUrl && searchResults.length === 0;
          return (
            <button
              key={sc.id}
              id={`media-shortcut-${sc.id}`}
              onClick={() => {
                setActiveMedia({ embedUrl: sc.embedUrl, rawUrl: sc.rawUrl, title: sc.label });
                setSearchResults([]);
              }}
              title={sc.rawUrl}
              style={{
                flex: 1, padding: '5px 2px',
                border: '1px solid',
                borderColor: isActive ? 'var(--accent-1)' : 'var(--border)',
                borderRadius: 'var(--radius-sm)',
                background: isActive ? 'rgba(99,102,241,0.18)' : 'transparent',
                color: isActive ? 'var(--accent-3)' : 'var(--text-muted)',
                cursor: 'pointer', fontSize: 10, fontWeight: 600,
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
                transition: 'all 0.15s ease',
                lineHeight: 1.2,
              }}
            >
              <span style={{ fontSize: 13 }}>{sc.label.split(' ')[0]}</span>
              <span style={{ fontSize: 9, opacity: 0.85 }}>{sc.label.split(' ').slice(1).join(' ')}</span>
            </button>
          );
        })}

        {/* Optional Search / Custom Link Toggle */}
        <button
          onClick={() => setShowSearch(!showSearch)}
          title={showSearch ? 'Aramayı Kapat' : 'YouTube Arama / Link'}
          style={{
            padding: '7px 8px',
            border: '1px solid',
            borderColor: showSearch ? 'var(--accent-1)' : 'var(--border)',
            borderRadius: 'var(--radius-sm)',
            background: showSearch ? 'rgba(99,102,241,0.15)' : 'transparent',
            color: showSearch ? 'var(--accent-3)' : 'var(--text-muted)',
            cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'all 0.15s ease',
          }}
        >
          {showSearch ? <X size={13} /> : <Search size={13} />}
        </button>
      </div>

      {/* Collapsible Search Input (Only shown if toggled by user) */}
      {showSearch && (
        <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border)', background: 'var(--bg-elevated)', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              id="media-custom-url"
              className="input"
              style={{ flex: 1, fontSize: 11, padding: '4px 8px' }}
              placeholder="Ara veya video/liste linki..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              onKeyDown={handleKeyDown}
              autoFocus
            />
            <button
              onClick={handleSearchOrPlay}
              disabled={isSearching}
              style={{
                padding: '0 8px',
                background: 'var(--accent-1)',
                color: '#fff',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              title="Arayın veya oynatın"
            >
              {isSearching ? <Loader2 size={13} className="spin" /> : <Search size={13} />}
            </button>
          </div>
        </div>
      )}

      {/* Active Track / Sub-header bar */}
      <div style={{
        padding: '4px 10px',
        background: 'var(--bg-elevated)',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontSize: 11,
        flexShrink: 0,
      }}>
        {searchResults.length > 0 ? (
          <button
            onClick={() => setSearchResults([])}
            style={{
              background: 'none', border: 'none', color: 'var(--accent-3)',
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4,
              fontSize: 11, fontWeight: 500, padding: 0,
            }}
          >
            <ArrowLeft size={12} /> Yayına Dön
          </button>
        ) : (
          <span style={{
            color: 'var(--text-secondary)',
            fontSize: 11,
            fontWeight: 500,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            maxWidth: 190,
          }}>
            {activeMedia?.title || 'Lofi Akışı'}
          </span>
        )}

        {activeMedia?.rawUrl && (
          <button
            onClick={() => openInBrowser(activeMedia.rawUrl)}
            style={{
              background: 'none', border: 'none', color: 'var(--text-muted)',
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4,
              fontSize: 11, padding: 0,
            }}
            title="Hata 151 veya embed engeli durumunda YouTube'da açın"
          >
            <ExternalLink size={12} /> YT'de Aç
          </button>
        )}
      </div>

      {/* Main Content Area: iframe or Search Results */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {searchResults.length > 0 ? (
          <div style={{ flex: 1, overflowY: 'auto', padding: 8 }}>
            {isSearching ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 40, gap: 10 }}>
                <Loader2 size={24} className="spin" style={{ color: 'var(--accent-1)' }} />
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>YouTube'da aranıyor...</span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {searchResults.map((item, idx) => (
                  <div
                    key={item.id + idx}
                    onClick={() => handleSelectResult(item)}
                    style={{
                      display: 'flex', gap: 10, cursor: 'pointer', padding: 6,
                      borderRadius: 8, background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                      transition: 'background 0.15s ease',
                    }}
                    className="hover-bright"
                  >
                    <div style={{ position: 'relative', width: 85, height: 48, flexShrink: 0 }}>
                      <img
                        src={item.thumb}
                        alt={item.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 4 }}
                      />
                      <div style={{
                        position: 'absolute', bottom: 2, right: 2,
                        background: 'rgba(0,0,0,0.7)', color: '#fff',
                        fontSize: 9, padding: '1px 3px', borderRadius: 2,
                        display: 'flex', alignItems: 'center', gap: 2,
                      }}>
                        {item.is_playlist ? <ListMusic size={10} /> : <Play size={10} />}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', overflow: 'hidden' }}>
                      <div style={{
                        fontSize: 11, fontWeight: 500,
                        display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                        overflow: 'hidden', lineHeight: 1.3
                      }}>
                        {item.title}
                      </div>
                      {item.channel && (
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
                          {item.channel}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          activeMedia?.embedUrl && (
            <iframe
              id="media-iframe"
              src={activeMedia.embedUrl}
              style={{ width: '100%', height: '100%', border: 'none' }}
              allow="autoplay; encrypted-media; picture-in-picture; accelerometer; clipboard-write; gyroscope"
              allowFullScreen
            />
          )
        )}
      </div>
    </div>
  );
}
