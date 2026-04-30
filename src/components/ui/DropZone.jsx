import { useState } from 'react';
import { open } from '@tauri-apps/plugin-dialog';
import { stat } from '@tauri-apps/plugin-fs';
import { Upload } from 'lucide-react';
import { useAppStore } from '../../store';

export default function DropZone({ onFiles, accept, multiple = true, label }) {
  const { t } = useAppStore();
  const [isHover, setIsHover] = useState(false);

  const handleClick = async () => {
    try {
      const extensions = [];
      if (accept) {
        Object.values(accept).forEach(exts => {
          exts.forEach(ext => extensions.push(ext.replace('.', '')));
        });
      }

      const selected = await open({
        multiple,
        filters: extensions.length > 0 ? [{ name: 'Files', extensions }] : [],
      });

      if (!selected) return;

      const paths = Array.isArray(selected) ? selected : [selected];
      const filesInfo = [];

      for (const p of paths) {
        const name = p.split(/[/\\]/).pop();
        let size = 0;
        try {
          const s = await stat(p);
          if (s) size = s.size;
        } catch (e) {
          console.warn("Failed to stat file", p, e);
        }
        filesInfo.push({ path: p, name, size });
      }

      if (filesInfo.length > 0) {
        onFiles(filesInfo);
      }
    } catch (err) {
      console.error('Dialog error:', err);
    }
  };

  return (
    <div
      onClick={handleClick}
      onMouseEnter={() => setIsHover(true)}
      onMouseLeave={() => setIsHover(false)}
      className={`drop-zone ${isHover ? 'dragging' : ''}`}
      style={{ cursor: 'pointer' }}
    >
      <div className="drop-zone-icon">
        <Upload size={36} style={{ color: 'var(--accent-3)', opacity: 0.8 }} />
      </div>
      <div className="drop-zone-text">
        {label || t('dropFilesHere')}
      </div>
      <div className="drop-zone-sub">Click here to browse files</div>
    </div>
  );
}
