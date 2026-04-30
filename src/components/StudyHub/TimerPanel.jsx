import { useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Coffee, Clock, AlarmClock } from 'lucide-react';
import { useTimerStore, useAppStore } from '../../store';
import { isPermissionGranted, requestPermission, sendNotification } from '@tauri-apps/plugin-notification';

function formatTime(seconds) {
  if (!isFinite(seconds) || seconds === undefined) return '00:00';
  const m = Math.floor(Math.abs(seconds) / 60).toString().padStart(2, '0');
  const s = (Math.abs(seconds) % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

const MODES = [
  { id: 'pomodoro',  icon: Coffee,     labelKey: 'pomodoro'  },
  { id: 'countdown', icon: AlarmClock, labelKey: 'countdown' },
  { id: 'stopwatch', icon: Clock,      labelKey: 'stopwatch' },
];

async function tryNotify(title, body) {
  try {
    let granted = await isPermissionGranted();
    if (!granted) {
      const result = await requestPermission();
      granted = result === 'granted';
    }
    if (granted) {
      await sendNotification({ title, body });
    }
  } catch (_) {
    // Notification not available in this context — silently ignore
  }
}

export default function TimerPanel({ onNoteChange, activeNote }) {
  const { t, addToast } = useAppStore();
  const {
    mode, setMode,
    setRunning,
    setCustomMinutes,
    pomodoroWork, pomodoroBreak,
    getTotal, reset,
  } = useTimerStore();

  const activeTimer = useTimerStore(s => s[s.mode]);
  const isRunning = activeTimer.isRunning;
  const elapsed = activeTimer.elapsed;
  const phase = activeTimer.phase || 'work';
  const customMinutes = useTimerStore(s => s.countdown.customMinutes);

  // We rely on the global App.jsx timer tick, so we don't start setInterval here.
  // We only track resets to notify.
  useEffect(() => {
    // Note: The global tick will handle updating the store.
    // If you need notifications, you can add them to the global tick in App.jsx or store.js,
    // but for simplicity, we let the user manually check or we just check if it hits exactly 0 here.
  }, [isRunning, mode, phase, elapsed]);

  const total = getTotal();
  const remaining = mode === 'stopwatch' ? elapsed : Math.max(0, total - elapsed);
  const progress = (mode === 'stopwatch' || !isFinite(total) || total === 0)
    ? 0
    : Math.min(1, elapsed / total);

  const r = 60;
  const circ = 2 * Math.PI * r;
  const strokeDash = circ * (1 - progress);

  const logToNote = () => {
    if (!activeNote) { addToast('Open a note first to log the session', 'info'); return; }
    const dur = mode === 'stopwatch' ? elapsed : (total - remaining);
    const modeLabel = { pomodoro: 'Pomodoro', countdown: 'Countdown', stopwatch: 'Stopwatch' }[mode];
    const logLine = `\n\n⏱ **${modeLabel} Session:** ${formatTime(dur)} — ${new Date().toLocaleTimeString()}`;
    onNoteChange(activeNote.id, { content: activeNote.content + logLine });
    addToast(t('sessionLogged'), 'success');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: 16 }}>
      {/* Mode Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 16 }}>
        {MODES.map(({ id, icon: Icon, labelKey }) => (
          <button
            key={id}
            id={`timer-mode-${id}`}
            onClick={() => setMode(id)}
            style={{
              flex: 1, padding: '6px 4px',
              border: `1px solid ${mode === id ? 'var(--accent-1)' : 'var(--border)'}`,
              borderRadius: 'var(--radius-sm)',
              background: mode === id ? 'rgba(99,102,241,0.15)' : 'transparent',
              color: mode === id ? 'var(--accent-3)' : 'var(--text-muted)',
              cursor: 'pointer', fontSize: 10, fontWeight: 600,
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
            }}
          >
            <Icon size={13} />
            {t(labelKey).slice(0, 6)}
          </button>
        ))}
      </div>

      {/* Countdown custom minutes */}
      {mode === 'countdown' && (
        <div style={{ marginBottom: 12 }}>
          <label className="text-sm text-muted">Duration (minutes)</label>
          <input
            id="countdown-minutes"
            type="number"
            className="input mt-2"
            min="1" max="999"
            value={customMinutes}
            onChange={e => { setCustomMinutes(parseInt(e.target.value) || 1); reset(); }}
          />
        </div>
      )}

      {/* Pomodoro phase badge */}
      {mode === 'pomodoro' && (
        <div style={{ textAlign: 'center', marginBottom: 10 }}>
          <span className={`badge ${phase === 'work' ? 'badge-accent' : 'badge-success'}`}>
            {phase === 'work' ? '🎯 Focus' : '☕ Break'}
          </span>
        </div>
      )}

      {/* SVG Ring */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
        <div style={{ position: 'relative', width: 148, height: 148 }}>
          <svg width="148" height="148" style={{ transform: 'rotate(-90deg)' }}>
            <circle cx="74" cy="74" r={r} fill="none" stroke="var(--bg-elevated)" strokeWidth="6" />
            {mode !== 'stopwatch' && (
              <circle
                cx="74" cy="74" r={r}
                fill="none"
                stroke={phase === 'break' ? 'var(--success)' : 'var(--accent-1)'}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={strokeDash}
                style={{ transition: 'stroke-dashoffset 1s linear' }}
              />
            )}
          </svg>
          <div style={{
            position: 'absolute', inset: 0,
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
          }}>
            <div style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '1.6rem', fontWeight: 600,
              color: 'var(--text-primary)',
            }}>
              {mode === 'stopwatch' ? formatTime(elapsed) : formatTime(remaining)}
            </div>
            {mode === 'pomodoro' && (
              <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
                {Math.ceil(remaining / 60)} {t('minutes')} left
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex gap-2 justify-center mb-3">
        <button id="timer-reset-btn" className="btn btn-secondary btn-icon" onClick={reset} title={t('reset')}>
          <RotateCcw size={14} />
        </button>
        <button
          id="timer-start-btn"
          className="btn btn-primary"
          onClick={() => setRunning(!isRunning)}
          style={{ minWidth: 90 }}
        >
          {isRunning ? <><Pause size={14} /> {t('pause')}</> : <><Play size={14} /> {t('start')}</>}
        </button>
      </div>

      {/* Log to note */}
      <button
        id="timer-log-btn"
        className="btn btn-secondary btn-sm w-full"
        onClick={logToNote}
        disabled={!activeNote}
        style={{ marginTop: 'auto' }}
      >
        📝 Log to Note
      </button>

      {mode === 'pomodoro' && (
        <div className="mt-3" style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center' }}>
          {pomodoroWork / 60}min focus · {pomodoroBreak / 60}min break
        </div>
      )}
    </div>
  );
}
