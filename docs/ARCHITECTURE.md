# Architecture Overview

## Data Flow

```
User Query
    │
    ▼
parseSearchQuery()          ← extracts operators, keywords, logic
    │
    ▼
searchVideos()              ← parallel fetch from Pixabay, Pexels, Archive
    │
    ├─ searchPixabay()
    ├─ searchPexels()
    └─ searchArchive()
         │
         ▼
    applyFilters()          ← operator-based post-filter (duration, resolution, etc.)
         │
         ▼
    Results Grid            ← user browses, previews, downloads
         │
         ▼
    addClip() → useEditor  ← clip added to project timeline
         │
         ▼
    Timeline Editor         ← trim, fade, overlay, reorder
         │
         ▼
    Export / Save Project   ← Base44 entity persistence
```

## Entity Schema

### VideoProject
Stores compilation project metadata and full timeline state.

### VideoClip
Stores individual clip metadata including trim points, fades, overlays.

### SearchHistory
Stores past queries with operator snapshots for quick re-run.

## Component Tree

```
App
├── SearchPage
│   ├── SearchBar (with OperatorBuilder)
│   ├── CategorySelector
│   ├── SourceSelector
│   ├── ResultsGrid
│   │   └── VideoCard (preview, download, add-to-project)
│   └── SearchHistory
│
├── EditorPage
│   ├── ProjectHeader
│   ├── ClipLibrary (sidebar)
│   ├── Timeline
│   │   ├── TimelineRuler
│   │   ├── ClipTrack (draggable clips)
│   │   └── Playhead
│   ├── ClipInspector (selected clip controls)
│   │   ├── TrimControls
│   │   ├── FadeControls
│   │   ├── TextOverlayEditor
│   │   └── ScreenOverlayEditor
│   └── PreviewPlayer
│
└── ProjectsPage
    └── ProjectCard (open, rename, delete)
```

## Search Operator Precedence

1. Source filter (`site:`, `source:`) — determines which APIs are queried
2. Keyword extraction — plain text terms
3. Logic operators (`OR`, `AND`, `NOT`) — applied to keyword matching
4. Post-fetch filters (`duration:`, `resolution:`, `category:`) — applied client-side

## Editor State Machine

Each clip in the timeline goes through:
```
[raw search result] → [added to library] → [placed on timeline] 
    → [trimmed] → [fades set] → [overlays added] → [ordered] → [exported]
```

Undo/redo is implemented via a history stack (max 50 states).
