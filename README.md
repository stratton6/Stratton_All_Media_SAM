# Stratton All Media (SAM) - Cloud Backend & Mobile App (APK)

**Stratton All Media (SAM)** is a universal media hub consisting of:
1. **Cloud REST Backend** (Django + `yt-dlp`): Extract, format, and stream video/audio from 1000+ platforms (YouTube, TikTok, Instagram Reels, Twitter/X, Facebook, Reddit, Pinterest, SoundCloud, Vimeo, etc.). Ready for **1-Click Render Deployment**.
2. **Mobile App (React Native / Expo)**: Built for **EAS Android APK compilation** featuring a universal video/audio downloader, full local device media scanner & player with VLC-style gesture controls, video-to-MP3 converter, equalizer presets, and private vault.

---

## 📁 Project Architecture

```
Stratton_All_Media_SAM/
├── backend/                       # Django REST API Backend (Render Ready)
│   ├── build.sh                   # Render automated build script
│   ├── Procfile                   # Gunicorn process config
│   ├── render.yaml                # Render Blueprint
│   ├── requirements.txt           # Django, DRF, yt-dlp, Gunicorn, Whitenoise, CORS
│   ├── sam_backend/               # Django project settings & root URLs
│   ├── api/                       # Downloader, platform, and proxy endpoints
│   │   ├── services/              # yt-dlp engine with format categorizer
│   │   ├── views.py               # Extract, batch extract, stream proxy, health check
│   │   └── urls.py
│   └── manage.py
│
├── mobile/                        # React Native Expo Mobile App (EAS Ready)
│   ├── app.json                   # Android permissions, media library, background audio
│   ├── eas.json                   # EAS APK build profiles (preview & production)
│   ├── package.json
│   ├── src/
│   │   ├── api/                   # Backend API client with dynamic Render URL
│   │   ├── context/               # Global state (DownloadContext, PlayerContext, ConfigContext)
│   │   ├── components/            # MiniPlayer, QualityModal, Header
│   │   ├── navigation/            # Bottom tabs & stack navigators
│   │   ├── screens/
│   │   │   ├── DownloaderScreen.tsx   # Universal link extractor & platform catalog
│   │   │   ├── DownloadsScreen.tsx    # Active downloads & completed media manager
│   │   │   ├── LocalMediaScreen.tsx   # Phone video & music explorer
│   │   │   ├── VideoPlayerScreen.tsx  # Gesture player (Brightness/Volume/Seek, PiP, Speed)
│   │   │   ├── AudioPlayerScreen.tsx  # Glowing music player with EQ & sleep timer
│   │   │   ├── ToolsScreen.tsx        # Video to MP3, audio trimmer, private vault, cleaner
│   │   │   └── SettingsScreen.tsx     # Dynamic Render backend URL & preferences
│   │   └── utils/
│   │       ├── mediaScanner.ts    # expo-media-library device scanner
│   │       └── formatters.ts      # Time, file size, bitrate utilities
│   └── App.tsx
└── render.yaml                    # Root Render Blueprint
```

---

## 🚀 1. Deploying the Backend to Render

1. Push your repository to GitHub.
2. Go to [Render Dashboard](https://dashboard.render.com/) and click **New +** -> **Blueprint**.
3. Select this repository. Render will automatically read `render.yaml` and set up the Python Web Service:
   - **Build Command**: `./build.sh`
   - **Start Command**: `gunicorn sam_backend.wsgi:application --bind 0.0.0.0:$PORT --workers 3 --timeout 120`
4. Copy your live Render URL (e.g. `https://stratton-all-media-api.onrender.com`).

### Testing Backend Locally:
```bash
cd backend
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
```
- Health Check: `http://localhost:8000/api/health/`
- Extraction Endpoint: `POST http://localhost:8000/api/extract/` with `{ "url": "https://..." }`

---

## 📱 2. Building the Mobile APK via EAS

The mobile app is pre-configured with `eas.json` for direct APK generation.

### Step 1: Install EAS CLI
```bash
npm install -g eas-cli
```

### Step 2: Log in to Expo
```bash
eas login
```

### Step 3: Build Standalone APK
Inside the `mobile/` directory, run:
```bash
cd mobile
eas build -p android --profile preview
```
- EAS will build a standalone `.apk` in the cloud.
- Once complete, you will receive a direct link to download and install the APK on any Android phone!

### Running in Development / Expo Go:
```bash
cd mobile
npx expo start
```

---

## ✨ Features Included

### 1. Universal Video & Audio Downloader
- **Smart Clipboard Auto-Detect**: Instantly prompts to download when you copy a video link from any app.
- **Quality Selector**: Choose 1080p Full HD, 720p HD, 480p SD, or pure 320kbps MP3 Audio.
- **Background Download Queue**: Live download speeds (MB/s), progress bars, pause/resume, and direct save to phone photo gallery.
- **Batch Extractor**: Paste multiple links for batch queueing.

### 2. Device Media Scanner & Local Player
- **Phone Media Explorer**: Scans all local videos and songs on your phone.
- **VLC / MX-Player Gesture Video Player**:
  - Left swipe: Screen brightness.
  - Right swipe: Media volume.
  - Horizontal swipe: Precision seek.
  - Double-tap: 10-second skip.
  - Speed selector (0.25x to 3.0x).
  - Background audio playback mode (keeps playing audio when screen is turned off).
  - Screen Lock mode.

### 3. Glowing Audio / Music Player
- Dynamic glowing album art visualizer.
- Persistent floating **Mini-Player** across all screens.
- **Equalizer Presets**: Bass Boost, Treble Boost, Vocal, Rock, Pop, Electronic, Flat.
- **Sleep Timer**: 15m, 30m, 45m, 60m.
- Playback Queue with quick jump.

### 4. Advanced Utilities
- **Video to MP3 Converter**: Extract audio tracks from videos.
- **Audio Trimmer**: Custom start/end time trimming to create ringtones.
- **Private Media Vault**: PIN-locked storage space for secret media.
- **Storage & Cache Cleaner**: Visual breakdown of storage with 1-tap cleaner.
