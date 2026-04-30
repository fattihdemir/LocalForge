import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ─── i18n Translations ───────────────────────────────────────────────────────
export const translations = {
  en: {
    // Nav
    fileTools: 'File Tools',
    studyHub: 'Study Hub',
    analyzer: 'Analyzer',
    settings: 'Settings',
    media: 'Media',
    aiAssistant: 'AI Assistant',
    // File Tools
    pdfTools: 'PDF Tools',
    imageTools: 'Image Tools',
    videoTools: 'Video Tools',
    mergePdf: 'Merge PDFs',
    splitPdf: 'Split PDF',
    pageCount: 'Page Count',
    extractText: 'Extract Text',
    processImage: 'Process Image',
    trimVideo: 'Trim Video',
    compressVideo: 'Compress Video',
    dropFilesHere: 'Drop files here',
    orClickToSelect: 'or click to select',
    processing: 'Processing...',
    process: 'Process',
    output: 'Output',
    width: 'Width',
    height: 'Height',
    quality: 'Quality',
    format: 'Format',
    startTime: 'Start (seconds)',
    endTime: 'End (seconds)',
    crf: 'Quality (CRF, lower=better)',
    // Study Hub
    newNote: 'New Note',
    search: 'Search notes...',
    untitled: 'Untitled Note',
    deleteNote: 'Delete Note',
    noNotes: 'No notes yet',
    startWriting: 'Create your first note',
    // Timer
    pomodoro: 'Pomodoro',
    countdown: 'Countdown',
    stopwatch: 'Stopwatch',
    start: 'Start',
    pause: 'Pause',
    reset: 'Reset',
    sessionLogged: 'Session logged to note',
    minutes: 'min',
    // Analyzer
    scanDirectory: 'Scan Directory',
    scanning: 'Scanning...',
    totalSize: 'Total Size',
    files: 'Files',
    folders: 'Folders',
    largestFiles: 'Largest Files',
    duplicates: 'Possible Duplicates',
    byType: 'By File Type',
    openInExplorer: 'Reveal',
    // AI
    dropPdf: 'Drop a PDF file here',
    dropImage: 'Drop an image here',
    dropVideo: 'Drop a video file here',
    customSource: 'Custom',
    askAnything: 'Ask anything or use the buttons below...',
    showPanel: 'Show Panel',
    hidePanel: 'Hide Panel',
    aiStatus: 'LM Studio Status',
    connected: 'Connected',
    disconnected: 'Disconnected',
    checking: 'Checking...',
    sendMessage: 'Send message...',
    send: 'Send',
    model: 'Model',
    summarizeNote: 'Summarize Note',
    generateFlashcards: 'Flashcards',
    explainPdf: 'Explain PDF',
    clearChat: 'Clear',
    // Settings
    theme: 'Theme',
    dark: 'Dark',
    light: 'Light',
    language: 'Language',
    // Common
    cancel: 'Cancel',
    confirm: 'Confirm',
    delete: 'Delete',
    save: 'Save',
    close: 'Close',
    success: 'Success',
    error: 'Error',
    noFilesSelected: 'No files selected',
    selectFiles: 'Select Files',
    addMore: 'Add More',
    removeAll: 'Remove All',
    done: 'Done',
  },
  tr: {
    // Nav
    fileTools: 'Dosya Araçları',
    studyHub: 'Çalışma Merkezi',
    analyzer: 'Analizci',
    settings: 'Ayarlar',
    media: 'Medya',
    aiAssistant: 'YZ Asistanı',
    // File Tools
    pdfTools: 'PDF Araçları',
    imageTools: 'Resim Araçları',
    videoTools: 'Video Araçları',
    mergePdf: 'PDF Birleştir',
    splitPdf: 'PDF Böl',
    pageCount: 'Sayfa Sayısı',
    extractText: 'Metin Çıkar',
    processImage: 'Resim İşle',
    trimVideo: 'Video Kes',
    compressVideo: 'Video Sıkıştır',
    dropFilesHere: 'Dosyaları buraya sürükle',
    orClickToSelect: 'ya da seçmek için tıkla',
    processing: 'İşleniyor...',
    process: 'İşle',
    output: 'Çıktı',
    width: 'Genişlik',
    height: 'Yükseklik',
    quality: 'Kalite',
    format: 'Format',
    startTime: 'Başlangıç (saniye)',
    endTime: 'Bitiş (saniye)',
    crf: 'Kalite (CRF, düşük=iyi)',
    // Study Hub
    newNote: 'Yeni Not',
    search: 'Not ara...',
    untitled: 'İsimsiz Not',
    deleteNote: 'Notu Sil',
    noNotes: 'Henüz not yok',
    startWriting: 'İlk notunu oluştur',
    // Timer
    pomodoro: 'Pomodoro',
    countdown: 'Geri Sayım',
    stopwatch: 'Kronometre',
    start: 'Başlat',
    pause: 'Duraklat',
    reset: 'Sıfırla',
    sessionLogged: 'Oturum nota eklendi',
    minutes: 'dk',
    // Analyzer
    scanDirectory: 'Klasör Tara',
    scanning: 'Taranıyor...',
    totalSize: 'Toplam Boyut',
    files: 'Dosyalar',
    folders: 'Klasörler',
    largestFiles: 'En Büyük Dosyalar',
    duplicates: 'Olası Tekrarlar',
    byType: 'Dosya Türüne Göre',
    openInExplorer: 'Göster',
    // AI
    dropPdf: 'Buraya bir PDF sürükleyin',
    dropImage: 'Buraya bir resim sürükleyin',
    dropVideo: 'Buraya bir video sürükleyin',
    customSource: 'Özel Bağlantı',
    askAnything: 'Bir şeyler sorun veya aşağıdaki düğmeleri kullanın...',
    showPanel: 'Paneli Göster',
    hidePanel: 'Paneli Gizle',
    aiStatus: 'LM Studio Durumu',
    connected: 'Bağlı',
    disconnected: 'Bağlantı Yok',
    checking: 'Kontrol ediliyor...',
    sendMessage: 'Mesaj gönder...',
    send: 'Gönder',
    model: 'Model',
    summarizeNote: 'Notu Özetle',
    generateFlashcards: 'Kartlar',
    explainPdf: 'PDF Açıkla',
    clearChat: 'Temizle',
    // Settings
    theme: 'Tema',
    dark: 'Koyu',
    light: 'Açık',
    language: 'Dil',
    // Common
    cancel: 'İptal',
    confirm: 'Onayla',
    delete: 'Sil',
    save: 'Kaydet',
    close: 'Kapat',
    success: 'Başarılı',
    error: 'Hata',
    noFilesSelected: 'Dosya seçilmedi',
    selectFiles: 'Dosya Seç',
    addMore: 'Daha Ekle',
    removeAll: 'Hepsini Sil',
    done: 'Tamamlandı',
  },
};

// ─── Main App Store ──────────────────────────────────────────────────────────
export const useAppStore = create(
  persist(
    (set, get) => ({
      // UI State
      activeModule: 'fileTools',
      rightPanelOpen: true,
      rightPanelTab: 'ai',
      theme: 'dark',
      language: 'en',
      ffmpegPath: '',

      setFfmpegPath: (path) => set({ ffmpegPath: path }),
      setActiveModule: (m) => set({ activeModule: m }),
      setRightPanelOpen: (v) => set({ rightPanelOpen: v }),
      setRightPanelTab: (t) => set({ rightPanelTab: t }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      toggleLanguage: () => set((s) => ({ language: s.language === 'en' ? 'tr' : 'en' })),

      // i18n helper
      t: (key) => {
        const lang = get().language;
        return translations[lang]?.[key] || translations['en'][key] || key;
      },

      // Toast notifications
      toasts: [],
      addToast: (message, type = 'info') => {
        const id = Date.now();
        set((s) => ({ toasts: [...s.toasts, { id, message, type }] }));
        setTimeout(() => {
          set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
        }, 4000);
      },
      removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    }),
    {
      name: 'localforge-settings',
      partialize: (state) => ({ theme: state.theme, language: state.language, ffmpegPath: state.ffmpegPath }),
    }
  )
);

// ─── Notes Store ──────────────────────────────────────────────────────────────
export const useNotesStore = create((set, get) => ({
  notes: [],
  activeNoteId: null,
  searchQuery: '',

  setNotes: (notes) => set({ notes }),
  setActiveNoteId: (id) => set({ activeNoteId: id }),
  setSearchQuery: (q) => set({ searchQuery: q }),

  getActiveNote: () => {
    const { notes, activeNoteId } = get();
    return notes.find((n) => n.id === activeNoteId) || null;
  },

  updateNoteLocally: (id, changes) => {
    set((s) => ({
      notes: s.notes.map((n) => (n.id === id ? { ...n, ...changes } : n)),
    }));
  },

  addNoteLocally: (note) => {
    set((s) => ({ notes: [note, ...s.notes], activeNoteId: note.id }));
  },

  removeNoteLocally: (id) => {
    set((s) => ({
      notes: s.notes.filter((n) => n.id !== id),
      activeNoteId: s.activeNoteId === id
        ? (s.notes.find((n) => n.id !== id)?.id || null)
        : s.activeNoteId,
    }));
  },

  getFilteredNotes: () => {
    const { notes, searchQuery } = get();
    if (!searchQuery.trim()) return notes;
    const q = searchQuery.toLowerCase();
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q)
    );
  },
}));

// ─── AI Store ─────────────────────────────────────────────────────────────────
export const useAIStore = create((set) => ({
  status: 'offline',    // 'online' | 'offline' | 'checking'
  models: [],
  selectedModel: '',
  messages: [],
  isLoading: false,

  setStatus: (s) => set({ status: s }),
  setModels: (m) => set({ models: m }),
  setSelectedModel: (m) => set({ selectedModel: m }),
  addMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
  setLoading: (v) => set({ isLoading: v }),
  clearMessages: () => set({ messages: [] }),
}));

// ─── Timer Store ──────────────────────────────────────────────────────────────
export const useTimerStore = create((set, get) => ({
  mode: 'pomodoro',       // 'pomodoro' | 'countdown' | 'stopwatch'
  
  pomodoro: { isRunning: false, elapsed: 0, phase: 'work' },
  countdown: { isRunning: false, elapsed: 0, customMinutes: 25 },
  stopwatch: { isRunning: false, elapsed: 0 },

  pomodoroWork: 25 * 60,
  pomodoroBreak: 5 * 60,

  setMode: (m) => set({ mode: m }),
  
  setRunning: (v) => set(s => ({ [s.mode]: { ...s[s.mode], isRunning: v } })),
  setElapsed: (e) => set(s => ({ [s.mode]: { ...s[s.mode], elapsed: e } })),
  setCustomMinutes: (m) => set(s => ({ countdown: { ...s.countdown, customMinutes: m } })),

  getTotal: () => {
    const s = get();
    if (s.mode === 'stopwatch') return Infinity;
    if (s.mode === 'pomodoro') return s.pomodoro.phase === 'work' ? s.pomodoroWork : s.pomodoroBreak;
    return s.countdown.customMinutes * 60;
  },

  reset: () => {
    set(s => ({
      [s.mode]: { ...s[s.mode], isRunning: false, elapsed: 0, phase: 'work' }
    }));
  },

  tick: () => {
    const s = get();
    const updates = {};
    
    ['pomodoro', 'countdown', 'stopwatch'].forEach(m => {
       const timer = s[m];
       if (!timer.isRunning) return;
       const next = timer.elapsed + 1;
       
       const total = m === 'pomodoro' 
         ? (timer.phase === 'work' ? s.pomodoroWork : s.pomodoroBreak)
         : (m === 'countdown' ? s.countdown.customMinutes * 60 : Infinity);
         
       if (m !== 'stopwatch' && next >= total) {
         if (m === 'pomodoro') {
           updates[m] = { ...timer, phase: timer.phase === 'work' ? 'break' : 'work', elapsed: 0 };
           const notifBody = timer.phase === 'work' ? '🎉 Focus session done! Time for a break.' : '💪 Break over! Back to focus.';
           import('@tauri-apps/plugin-notification').then(({ sendNotification }) => sendNotification({ title: 'LocalForge', body: notifBody })).catch(()=>{});
         } else {
           updates[m] = { ...timer, isRunning: false, elapsed: 0 };
           import('@tauri-apps/plugin-notification').then(({ sendNotification }) => sendNotification({ title: 'LocalForge', body: '⏰ Countdown finished!' })).catch(()=>{});
         }
       } else {
         updates[m] = { ...timer, elapsed: next };
       }
    });

    if (Object.keys(updates).length > 0) {
      set(updates);
    }
  },
}));
