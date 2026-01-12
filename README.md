# YouTube Playlist Duration Calculator

[![YouTube Data API v3](https://img.shields.io/badge/YouTube-Data_API_v3-red?style=flat-square&logo=youtube)](https://developers.google.com/youtube/v3)
[![Next.js](https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](https://opensource.org/licenses/MIT)

> **[Türkçe README için tıklayın](README.tr.md)**

A web application that calculates the total duration of YouTube playlists and provides detailed video statistics.

![App Screenshot](screenshots/demo.png)

![Video Table](screenshots/video-table.png)

## Features

- **Total Duration Calculation** - Calculate the total watch time of any YouTube playlist
- **Range Selection** - Select specific video ranges (e.g., videos 5-20)
- **Quick Filters** - One-click buttons for "All", "First 10", "Last 10"
- **Detailed Statistics** - Average duration, longest/shortest video, percentage breakdown
- **Export Options** - Download as CSV or copy results to clipboard
- **Shareable Links** - Share results via URL parameters
- **Modern Dark Theme** - Glassmorphism UI design
- **Smart Caching** - 10-minute cache to minimize API calls

## Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) 18.x or later
- A YouTube Data API v3 key (free)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/osmanveyetkin/YouTube-playlist-duration-calculator-YTV3API.git
   cd YouTube-playlist-duration-calculator-YTV3API
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up your API key** (see [Getting Your API Key](#getting-your-youtube-api-key) below)
   ```bash
   cp .env.example .env.local
   # Edit .env.local and add your API key
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open in browser**: [http://localhost:3000](http://localhost:3000)

## Getting Your YouTube API Key

### Step 1: Go to Google Cloud Console
Visit [console.cloud.google.com](https://console.cloud.google.com) and sign in with your Google account.

### Step 2: Create a New Project
1. Click **"Select a project"** at the top
2. Click **"New Project"**
3. Enter a project name (e.g., `youtube-playlist-calculator`)
4. Click **"Create"**

### Step 3: Enable YouTube Data API v3
1. In the left menu, go to **"APIs & Services"** → **"Library"**
2. Search for **"YouTube Data API v3"**
3. Click on it, then click **"Enable"**

### Step 4: Create API Key
1. Go to **"APIs & Services"** → **"Credentials"**
2. Click **"+ CREATE CREDENTIALS"** → **"API Key"**
3. Copy your new API key

### Step 5: Add to Project
Create a `.env.local` file in the project root:
```env
YOUTUBE_API_KEY=your_api_key_here
```

> **Important:** Never commit your API key to Git. The `.env.local` file is already in `.gitignore`.

### API Quota Information
- Free quota: 10,000 units per day
- Average playlist calculation: 100-200 units
- Estimated daily usage: 50+ playlist calculations

## Usage

1. Enter a YouTube playlist URL or ID:
   - Full URL: `https://www.youtube.com/playlist?list=PL...`
   - Or just the ID: `PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf`

2. Optionally select a range (e.g., 5-20)

3. Click **"Hesapla"** (Calculate)

4. View results, export to CSV, or share the link

## Technical Details

### API Strategy
- Uses `playlistItems.list` with pagination (50 items per page)
- Batches video IDs for `videos.list` (50 IDs per request)
- Implements 10-minute in-memory caching

### Supported URL Formats
- `https://www.youtube.com/playlist?list=PL...`
- `https://youtube.com/playlist?list=PL...`
- `https://www.youtube.com/watch?v=xxx&list=PL...`
- Direct playlist IDs: `PL...`, `UU...`, `FL...`

### Error Handling
- Private/deleted videos marked as "Unavailable"
- Clear error messages for invalid playlists
- Quota exceeded notifications

## Project Structure

```
src/
├── app/
│   ├── api/playlist/route.ts   # API endpoint
│   ├── globals.css              # Styles
│   ├── layout.tsx               # Layout
│   └── page.tsx                 # Main page
└── lib/
    ├── types.ts                 # TypeScript types
    └── youtube.ts               # YouTube API utilities
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) for details.

## Built With

This project was developed with the assistance of [Antigravity](https://deepmind.google/) AI coding assistant.

---

Made by [Osman Yetkin](https://github.com/osmanveyetkin)
