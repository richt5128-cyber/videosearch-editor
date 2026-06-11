# 🎬 VideoSearch Editor

A powerful video search engine and compilation editor for finding, curating, and editing downloadable videos.

## Features

### 🔍 Search Engine
- **Operator-enhanced search** — use advanced operators like `site:`, `filetype:`, `intitle:`, `before:`, `after:`, `resolution:`, `duration:`, `license:`
- **Category filtering** — filter by user-defined video types (Sports, Nature, Gaming, News, Music, etc.)
- **Multi-source search** — searches across Pixabay, Pexels, Internet Archive, YouTube, Vimeo, and more
- **Search history** — saved queries with operator snapshots

### ✂️ Editor
- **Timeline editor** — drag-and-drop clip arrangement
- **Trim & cut** — set in/out points with frame accuracy
- **Fade in / Fade out** — smooth audio and video fades
- **Text overlays** — add titles, captions, lower-thirds with fonts, colors, and animations
- **Screen overlays** — color grading, blur, vignette, watermark
- **Clip replacement** — swap a clip in the timeline without losing edits
- **Copy / Paste clips** — duplicate clips across projects

### 📁 Project Management
- Organize by compilation category
- Tag-based clip library
- Export-ready timeline

## Tech Stack

- **Frontend:** React + Vite + Tailwind CSS
- **Video Processing:** FFmpeg.wasm (browser-based)
- **State Management:** Zustand
- **Storage:** Base44 Entities (VideoProject, VideoClip, SearchHistory)

## Project Structure

```
videosearch-editor/
├── src/
│   ├── components/
│   │   ├── search/        # Search engine UI
│   │   ├── editor/        # Timeline & editing tools
│   │   ├── clips/         # Clip library & management
│   │   └── ui/            # Shared UI components
│   ├── pages/             # App pages/routes
│   ├── api/               # Search API integrations
│   ├── hooks/             # Custom React hooks
│   ├── utils/             # Helpers (operators, formatters)
│   └── styles/            # Global CSS
├── public/                # Static assets
├── docs/                  # Documentation
└── scripts/               # Build & deploy scripts
```

## Getting Started

```bash
npm install
npm run dev
```

## Search Operators

| Operator | Example | Description |
|---|---|---|
| `site:` | `site:archive.org` | Limit to source |
| `filetype:` | `filetype:mp4` | File format filter |
| `intitle:` | `intitle:nature` | Match in title |
| `duration:` | `duration:>60` | Duration in seconds |
| `resolution:` | `resolution:1080` | Video resolution |
| `before:` | `before:2024-01-01` | Date range filter |
| `after:` | `after:2020-01-01` | Date range filter |
| `license:` | `license:free` | License type |
| `category:` | `category:sports` | User category |

## License

MIT
