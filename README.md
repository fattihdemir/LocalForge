# LocalForge

LocalForge is a completely offline, local-first productivity toolkit. It is designed to provide powerful utilities for your daily workflows without requiring an internet connection or relying on cloud services. Your data stays on your machine.

## Screenshots

| Dark Mode | Light Mode |
| :---: | :---: |
| ![LocalForge Dark Mode](./docs/screenshots/dark.png) | ![LocalForge Light Mode](./docs/screenshots/light.png) |

## Features

- **File Tools:** Merge/Split PDFs, extract text, resize images, and compress/trim videos locally.
- **Study Hub:** A markdown-supported, searchable note-taking environment.
- **Encryption:** AES-256-GCM text encryption with PBKDF2 key derivation — zero data leaves your device.
- **Timers:** Built-in Pomodoro, Stopwatch, and Countdown.
- **Analyzer:** Scan directories to identify large files and duplicates.
- **Local AI:** Integrated with LM Studio for offline AI assistance, note summarization, and context-aware chat.
- **Media Player:** Built-in player with Lofi/Chillhop streams and YouTube search integration.

## Privacy & Security

LocalForge operates under a strict **local-first** philosophy:
- Your notes, files, and data are processed and stored entirely on your local file system.
- The AI integration works exclusively with your local LM Studio instance.
- No telemetry, no tracking, and no external data transmission (except when explicitly fetching YouTube media).

## Installation (Windows)

1. Download the latest `LocalForge_*_x64-setup.exe` installer from the [Releases](https://github.com/fattihdemir/LocalForge/releases) page and run it.
2. **Optional Requirements** (only needed for specific features):
   - **[LM Studio](https://lmstudio.ai/):** Required for local AI chat features (running on `localhost:1234`).
   - **[FFmpeg](https://ffmpeg.org/):** Required for video trimming and compression tools.

## Development Setup

### Prerequisites

- [Node.js](https://nodejs.org/)
- [Rust](https://rustup.rs/)
- [LM Studio](https://lmstudio.ai/) (Running on `localhost:1234` for AI features)
- [FFmpeg](https://ffmpeg.org/) (Required for video processing tools)

### Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run tauri dev
   ```

### Building for Production

To generate a standalone installer:

```bash
npm run tauri build
```

The compiled setup file will be generated in `src-tauri/target/release/bundle/nsis/`.
