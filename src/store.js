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
    qrGenerator: 'QR Generator',
    translator: 'Translator',
    markdownEditor: 'Markdown Editor',
    textEncryptor: 'Text Encryptor',
    dataViewer: 'Data Viewer',
    screenshotTool: 'Screenshot & Notes',
    extensionChanger: 'Extension Changer',
    // Markdown Editor
    mdNewDoc: 'New',
    mdOpenFile: 'Open File',
    mdSaveFile: 'Save File',
    mdExportPdf: 'Export PDF',
    mdPreview: 'Preview',
    mdEdit: 'Edit',
    mdSplit: 'Split View',
    mdPlaceholder: 'Start writing Markdown...',
    // Text Encryptor
    encInput: 'Text to Encrypt / Decrypt',
    encPassword: 'Password',
    encEncrypt: 'Encrypt',
    encDecrypt: 'Decrypt',
    encOutput: 'Result',
    encCopy: 'Copy Result',
    encClear: 'Clear',
    encSuccess: 'Done!',
    encError: 'Wrong password or invalid data',
    encShowPass: 'Show password',
    // Data Viewer
    dvOpen: 'Open File',
    dvDropHint: 'Drop a .json or .csv file here',
    dvRows: 'rows',
    dvCols: 'columns',
    dvSave: 'Save Changes',
    dvExport: 'Export',
    dvSearch: 'Search...',
    // Screenshot Tool
    ssOpen: 'Open Image',
    ssPaste: 'Paste from Clipboard',
    ssSave: 'Save PNG',
    ssCopy: 'Copy Image',
    ssClear: 'Clear Canvas',
    ssPen: 'Pen',
    ssText: 'Text',
    ssRect: 'Rectangle',
    ssArrow: 'Arrow',
    ssHighlight: 'Highlight',
    ssColor: 'Color',
    ssSize: 'Size',
    ssUndo: 'Undo',
    ssHint: 'Open or paste an image to start annotating',
    // Extension Changer
    exSelectFiles: 'Select Files',
    exNewExt: 'New Extension',
    exPreview: 'Preview',
    exApply: 'Apply Rename',
    exClear: 'Clear List',
    exOldName: 'Original Name',
    exNewName: 'New Name',
    exStatus: 'Status',
    exSuccess: 'Renamed successfully',
    exHint: 'Select files to rename their extension in batch',
    // File Tools
    pdfTools: 'PDF Tools',
    imageTools: 'Image Tools',
    videoTools: 'Video Tools',
    mergePdf: 'Merge PDFs',
    splitPdf: 'Split PDF',
    pageCount: 'Page Count',
    extractText: 'Extract Text',
    summarizePdf: 'Summarize PDF',
    analyzePdf: 'Analyze with AI',
    editPdfText: 'Edit Extracted Text',
    videoAiInfo: 'AI Info',
    pdfContextActive: 'PDF context sent to AI Chat ✓',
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
    explainSelection: 'Explain Selection',
    summarizeSelection: 'Summarize Selection',
    // QR Generator
    qrText: 'Content',
    qrTextPlaceholder: 'Enter URL, text, phone number...',
    qrSize: 'Size',
    qrErrorLevel: 'Error Correction',
    qrDownload: 'Download PNG',
    qrCopy: 'Copy Image',
    qrMode: 'Type',
    qrModeUrl: 'URL / Link',
    qrModeText: 'Plain Text',
    qrModePhone: 'Phone Number',
    qrModeEmail: 'E-Mail',
    qrModeWifi: 'Wi-Fi Network',
    qrSsid: 'Network Name (SSID)',
    qrPassword: 'Password',
    qrWifiEncryption: 'Encryption',
    qrGenerate: 'Generate QR',
    qrPreview: 'QR Preview',
    qrEmptyState: 'Fill in the content above to generate a QR code instantly',
    qrColors: 'Colors',
    qrForeground: 'Foreground Color',
    qrBackground: 'Background Color',
    qrCopied: 'QR code copied!',
    qrDownloaded: 'QR code downloaded!',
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
    qrGenerator: 'QR Üretici',
    translator: 'Çeviri',
    markdownEditor: 'Markdown Editör',
    textEncryptor: 'Metin Şifreleyici',
    dataViewer: 'Veri Görüntüleyici',
    screenshotTool: 'Ekran Görüntüsü & Notlar',
    extensionChanger: 'Uzantı Değiştirici',
    // Markdown Editor
    mdNewDoc: 'Yeni',
    mdOpenFile: 'Dosya Aç',
    mdSaveFile: 'Kaydet',
    mdExportPdf: 'PDF Aktar',
    mdPreview: 'Önizleme',
    mdEdit: 'Düzenle',
    mdSplit: 'Bölünmüş Görünüm',
    mdPlaceholder: 'Markdown yazmaya başlayın...',
    // Text Encryptor
    encInput: 'Şifrelenecek / Çözülecek Metin',
    encPassword: 'Şifre',
    encEncrypt: 'Şifrele',
    encDecrypt: 'Şifre Çöz',
    encOutput: 'Sonuç',
    encCopy: 'Sonucu Kopyala',
    encClear: 'Temizle',
    encSuccess: 'Tamamlandı!',
    encError: 'Hatalı şifre veya geçersiz veri',
    encShowPass: 'Şifreyi göster',
    // Data Viewer
    dvOpen: 'Dosya Aç',
    dvDropHint: '.json veya .csv dosyasını buraya bırakın',
    dvRows: 'satır',
    dvCols: 'sütun',
    dvSave: 'Değişiklikleri Kaydet',
    dvExport: 'Dışa Aktar',
    dvSearch: 'Ara...',
    // Screenshot Tool
    ssOpen: 'Görüntü Aç',
    ssPaste: 'Panodan Yapıştır',
    ssSave: 'PNG Kaydet',
    ssCopy: 'Görüntüyü Kopyala',
    ssClear: 'Tuvali Temizle',
    ssPen: 'Kalem',
    ssText: 'Metin',
    ssRect: 'Dikdörtgen',
    ssArrow: 'Ok',
    ssHighlight: 'Vurgulama',
    ssColor: 'Renk',
    ssSize: 'Boyut',
    ssUndo: 'Geri Al',
    ssHint: 'Açıklama eklemek için görüntü açın veya yapıştırın',
    // Extension Changer
    exSelectFiles: 'Dosya Seç',
    exNewExt: 'Yeni Uzantı',
    exPreview: 'Önizleme',
    exApply: 'Yeniden Adlandır',
    exClear: 'Listeyi Temizle',
    exOldName: 'Eski Ad',
    exNewName: 'Yeni Ad',
    exStatus: 'Durum',
    exSuccess: 'Başarıyla yeniden adlandırıldı',
    exHint: 'Uzantıyı toplu değiştirmek için dosya seçin',
    // File Tools
    pdfTools: 'PDF Araçları',
    imageTools: 'Resim Araçları',
    videoTools: 'Video Araçları',
    mergePdf: 'PDF Birleştir',
    splitPdf: 'PDF Böl',
    pageCount: 'Sayfa Sayısı',
    extractText: 'Metin Çıkar',
    summarizePdf: 'PDF Özetle',
    analyzePdf: 'AI ile Analiz Et',
    editPdfText: 'Çıkarılan Metni Düzenle',
    videoAiInfo: 'AI Bilgi Al',
    pdfContextActive: 'PDF bağlamı AI Sohbet\'e gönderildi ✓',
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
    explainSelection: 'Seçileni Açıkla',
    summarizeSelection: 'Seçileni Özetle',
    // QR Üretici
    qrText: 'İçerik',
    qrTextPlaceholder: 'URL, metin, telefon numarası...',
    qrSize: 'Boyut',
    qrErrorLevel: 'Hata Düzeltme',
    qrDownload: 'PNG İndir',
    qrCopy: 'Görseli Kopyala',
    qrMode: 'Tür',
    qrModeUrl: 'URL / Bağlantı',
    qrModeText: 'Düz Metin',
    qrModePhone: 'Telefon Numarası',
    qrModeEmail: 'E-Posta',
    qrModeWifi: 'Wi-Fi Ağı',
    qrSsid: 'Ağ Adı (SSID)',
    qrPassword: 'Şifre',
    qrWifiEncryption: 'Şifreleme',
    qrGenerate: 'QR Oluştur',
    qrPreview: 'QR Önizleme',
    qrEmptyState: 'Anında QR oluşturmak için yukarıya içerik girin',
    qrColors: 'Renkler',
    qrForeground: 'Ön Plan Rengi',
    qrBackground: 'Arka Plan Rengi',
    qrCopied: 'QR kod kopyalandı!',
    qrDownloaded: 'QR kod indirildi!',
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
      defaultModule: 'fileTools',
      rightPanelOpen: true,
      rightPanelTab: 'ai',
      aiPanelVisible: true,
      theme: 'dark',
      language: 'en',
      ffmpegPath: '',

      setFfmpegPath: (path) => set({ ffmpegPath: path }),
      setActiveModule: (m) => set({ activeModule: m }),
      setDefaultModule: (m) => set({ defaultModule: m, activeModule: m }),
      setRightPanelOpen: (v) => set({ rightPanelOpen: v }),
      setRightPanelTab: (t) => set({ rightPanelTab: t }),
      setAiPanelVisible: (v) => set({ aiPanelVisible: v }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      toggleLanguage: () => set((s) => ({ language: s.language === 'en' ? 'tr' : 'en' })),

      // i18n helper
      t: (key) => {
        const lang = get().language;
        return translations[lang]?.[key] || translations['en'][key] || key;
      },

      // Toast notifications
      toasts: [],
      addToast: (message, type = 'info', options = {}) => {
        const id = Date.now() + Math.random();
        const { duration = 4000, actionLabel, onAction } = options;
        set((s) => ({ toasts: [...s.toasts, { id, message, type, actionLabel, onAction }] }));
        if (duration > 0) {
          setTimeout(() => {
            set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
          }, duration);
        }
        return id;
      },
      removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    }),
    {
      name: 'localforge-settings',
      partialize: (state) => ({
        theme: state.theme,
        language: state.language,
        ffmpegPath: state.ffmpegPath,
        defaultModule: state.defaultModule,
        activeModule: state.activeModule,
        aiPanelVisible: state.aiPanelVisible,
      }),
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
  pdfContext: null,     // { fileName: string, text: string } | null

  setStatus: (s) => set({ status: s }),
  setModels: (m) => set({ models: m }),
  setSelectedModel: (m) => set({ selectedModel: m }),
  addMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
  setLoading: (v) => set({ isLoading: v }),
  clearMessages: () => set({ messages: [] }),
  setPdfContext: (ctx) => set({ pdfContext: ctx }),
  clearPdfContext: () => set({ pdfContext: null }),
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
