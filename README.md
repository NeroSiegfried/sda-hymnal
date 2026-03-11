# SDA Hymnal App

A cross-platform iOS/Android hymnal app for Seventh-day Adventist worship, built with React Native (Expo).

## ✨ Key Features

### 🎵 SATB Voice Part Playback (Core Innovation)
- **Four independent voice parts**: Soprano, Alto, Tenor, Bass
- **Any combination**: Toggle each part on/off — play soprano alone, just tenor + bass, all four, etc.
- **Sine-wave synthesis**: Generates WAV audio on-device from MIDI note data
- Helps singers learn their individual parts for unfamiliar hymns

### 📋 Dual View Modes
- **Sheet Music View**: Displays treble & bass staves with color-coded note dots for each active voice part, plus a legend and compact lyrics
- **Lyrics View**: Clean, large-text display of all verses in a card layout — ideal for congregational singing

### 🔍 Search
- Search by hymn number, title, author, or lyrics content
- Instant filtering as you type

### ❤️ Favourites
- Tap the heart icon on any hymn to bookmark it
- Persisted across app sessions via AsyncStorage

### 📂 Sections / Themes
- Hymns grouped by theme (Worship & Praise, Sabbath, Faith & Trust, Grace & Mercy, Prayer, etc.)
- **Developer-configurable**: Add/edit sections in `src/data/sections.ts`

## 📁 Project Structure

```
app/                          # Expo Router screens (file-based routing)
├── _layout.tsx               # Root layout (Stack + FavouritesProvider)
├── (tabs)/
│   ├── _layout.tsx           # Tab navigator (Hymns / Sections / Favourites)
│   ├── index.tsx             # Hymns list with search
│   ├── sections.tsx          # Browse by theme
│   └── favourites.tsx        # Bookmarked hymns
└── hymn/
    ├── [id].tsx              # Hymn detail (sheet/lyrics + playback)
    └── section.tsx           # Hymns filtered by a section

src/
├── audio/
│   └── engine.ts             # WAV synthesis & playback engine
├── components/
│   ├── SheetMusicView.tsx    # SVG staff + note rendering
│   ├── LyricsView.tsx        # Verse card display
│   ├── VoicePartSelector.tsx # S/A/T/B toggle buttons
│   └── PlaybackControls.tsx  # Play/Pause/Stop + progress bar
├── constants/
│   └── theme.ts              # Colors, spacing, typography
├── data/
│   ├── hymns.ts              # Hymn database (with SATB MIDI data)
│   └── sections.ts           # Theme/section definitions
├── store/
│   └── favourites.tsx        # Favourites context + AsyncStorage
└── types/
    └── index.ts              # TypeScript type definitions
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- [Expo CLI](https://docs.expo.dev/get-started/installation/)
- iOS Simulator (Xcode) or Android Emulator, or the Expo Go app on a physical device

### Run the App

```bash
# Install dependencies (already done if you cloned this)
npm install

# Start the Expo development server
npx expo start

# Then press:
#   i  — open iOS Simulator
#   a  — open Android Emulator
#   Scan QR code with Expo Go app on a physical device
```

## 🎼 Adding Hymns

Edit `src/data/hymns.ts` to add new hymns. Each hymn needs:

```typescript
{
  number: 4,
  title: 'Your Hymn Title',
  author: 'Author Name',
  composer: 'Composer Name',
  tuneName: 'TUNE NAME',
  timeSignature: '4/4',
  keySignature: 'C',
  tempo: 100,
  sectionIds: ['worship'],  // references to section IDs
  verses: [
    { number: 1, lines: ['Line 1', 'Line 2', ...] },
  ],
  voiceParts: {
    soprano: { notes: [{ midi: 60, duration: 1 }, ...] },
    alto:    { notes: [{ midi: 57, duration: 1 }, ...] },
    tenor:   { notes: [{ midi: 48, duration: 1 }, ...] },
    bass:    { notes: [{ midi: 36, duration: 1 }, ...] },
  },
}
```

**MIDI note reference**: C4 = 60, D4 = 62, E4 = 64, F4 = 65, G4 = 67, A4 = 69, B4 = 71

## 📂 Adding Sections/Themes

Edit `src/data/sections.ts`:

```typescript
{
  id: 'new-section',
  name: 'New Section Name',
  description: 'Description for users',
  order: 11,
}
```

Then reference `'new-section'` in each hymn's `sectionIds` array.

## 🏗️ Architecture Decisions

- **Expo SDK 55 + expo-router**: File-based routing, simple navigation
- **expo-av**: Audio playback from generated WAV files
- **expo-file-system**: Cache WAV files using the new class-based API
- **react-native-svg**: Render staff lines and note dots for sheet music
- **AsyncStorage**: Persist favourites locally
- **Sine-wave synthesis**: Lightweight, no external audio assets needed. For richer sound, swap `renderVoice()` with a soundfont-based library

## 📜 License

This project is for personal/church use.
