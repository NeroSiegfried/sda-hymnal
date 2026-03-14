# SDA Hymnal App — Nova Harmonizer

A cross-platform iOS/Android hymnal app for Seventh-day Adventist worship, built with React Native (Expo). Features **AI-powered 4-part harmony generation** using Amazon Nova.

> 🏆 Built for the [Amazon Nova AI Hackathon](https://amazon-nova.devpost.com/)

## ✨ Key Features

### 🤖 Nova Harmonizer (Amazon Nova AI)
- **Melody → 4-part harmony**: Enter a soprano melody and Amazon Nova generates Alto, Tenor, and Bass parts following music theory rules
- **Music Theory Analysis**: Nova Maestro explains chord progressions, voice leading, and cadences
- **Multiple styles**: Hymnal, Chorale, Classical, Gospel voicings
- **Real-time preview**: See the generated score in sheet music view and hear all 4 parts
- **Save as custom hymn**: Generated harmonizations become playable hymns in your library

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
├── _layout.tsx               # Root layout (Stack + providers)
├── (tabs)/
│   ├── _layout.tsx           # Tab navigator
│   ├── index.tsx             # Hymns list with search
│   ├── sections.tsx          # Browse by theme
│   ├── favourites.tsx        # Bookmarked hymns
│   └── create.tsx            # Create/import hymns + Nova AI
└── hymn/
    ├── [id].tsx              # Hymn detail (sheet/lyrics + playback)
    ├── section.tsx           # Hymns filtered by a section
    ├── harmonize.tsx         # Nova Harmonizer (melody → SATB)
    ├── aws-settings.tsx      # AWS credential management
    ├── create.tsx            # Manual hymn entry
    ├── scan.tsx              # OCR sheet music scanning
    └── edit.tsx              # Edit existing hymns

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
│   ├── favourites.tsx        # Favourites context + AsyncStorage
│   └── aws.tsx               # AWS credential store (secure, runtime-entered)
├── services/
│   ├── nova.ts               # Amazon Bedrock Converse API + SigV4 signing
│   ├── harmonizer.ts         # Nova Harmonizer (melody → SATB)
│   └── ocr.ts                # OCR with OpenAI/Google/Groq/Nova providers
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

### Setting Up Amazon Nova (AWS Bedrock)

The Nova Harmonizer and Nova OCR features require AWS credentials with access to Amazon Bedrock. Credentials are entered in the app at runtime — they are **never stored in source code**.

#### Step 1: Create an AWS Account
1. Go to [aws.amazon.com](https://aws.amazon.com/) and click **Create an AWS Account**
2. Complete the sign-up process (free tier is sufficient)

#### Step 2: Create an IAM User with Bedrock Access
1. Open the [IAM Console](https://console.aws.amazon.com/iam/)
2. Click **Users** → **Create user**
3. Enter a username (e.g. `sda-hymnal-app`)
4. Click **Next** → **Attach policies directly**
5. Search for and select **`AmazonBedrockFullAccess`**
6. Click **Next** → **Create user**

#### Step 3: Generate Access Keys
1. Click on your new user → **Security credentials** tab
2. Scroll to **Access keys** → **Create access key**
3. Select **"Application running outside AWS"** → **Next** → **Create access key**
4. ⚠️ **Copy both the Access Key ID and Secret Access Key** — the secret is only shown once!

#### Step 4: Enable Nova Models in Bedrock
1. Open the [Amazon Bedrock Console](https://console.aws.amazon.com/bedrock/)
2. Make sure you're in the **us-east-1** region (or your chosen region)
3. Click **Model access** in the left sidebar
4. Click **Manage model access**
5. Check the boxes for **Amazon Nova** models (Nova 2 Lite, Nova Pro, etc.)
6. Click **Save changes** — access is typically granted within a few minutes

#### Step 5: Enter Credentials in the App
1. Open the SDA Hymnal app
2. Go to the **Create** tab
3. Tap **AWS Settings**
4. Select your region, paste your Access Key ID and Secret Access Key
5. Tap **Save Credentials**

> 🔒 **Security**: Credentials are stored locally on your device using AsyncStorage. They are never embedded in the app bundle, committed to source control, or sent anywhere except directly to Amazon Bedrock via HTTPS.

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

- **Expo SDK 54 + expo-router**: File-based routing, simple navigation
- **expo-av**: Audio playback from generated WAV files
- **expo-file-system**: Cache WAV files using the new class-based API
- **react-native-svg**: Render staff lines and note dots for sheet music
- **AsyncStorage**: Persist favourites, custom hymns, and AWS credentials locally
- **Sine-wave synthesis**: Lightweight, no external audio assets needed
- **AWS SigV4 signing (pure JS)**: Direct Bedrock API calls without the AWS SDK — uses Web Crypto API for SHA-256/HMAC, works in React Native and Web
- **Runtime credential entry**: AWS keys are entered by the user in-app and stored in AsyncStorage — never in source code, env vars, or the JS bundle
- **Client-side rate limiting**: 2-second minimum interval between API calls prevents accidental cost spikes
- **Input sanitization**: Prompt length limits and control character stripping on all AI inputs

## 🔒 Security

- AWS credentials are **never** stored in `.env`, source code, or the JS bundle
- Credentials are entered at runtime via the AWS Settings screen and stored in AsyncStorage
- All prompts are sanitized (length-limited, control chars stripped) before being sent to Bedrock
- Client-side rate limiting prevents accidental API abuse
- IAM best practice: Create a dedicated user with only `AmazonBedrockFullAccess` — no admin permissions

## 📜 License

This project is for personal/church use.
