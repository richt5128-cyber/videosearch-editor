/**
 * Editor Utilities — clip manipulation, timeline math, overlay helpers
 */

/**
 * Create a new blank clip object
 */
export function createClip(overrides = {}) {
  return {
    id: crypto.randomUUID(),
    title: 'Untitled Clip',
    url: '',
    thumbnail: '',
    duration: 0,
    source: '',
    startTrim: 0,       // seconds from clip start
    endTrim: null,      // seconds from clip start (null = full clip)
    fadeIn: 0,          // fade-in duration in seconds
    fadeOut: 0,         // fade-out duration in seconds
    volume: 1.0,        // 0.0 to 1.0
    speed: 1.0,         // playback speed multiplier
    textOverlays: [],
    screenOverlays: [],
    order: 0,
    selected: false,
    ...overrides,
  };
}

/**
 * Create a text overlay object
 */
export function createTextOverlay(overrides = {}) {
  return {
    id: crypto.randomUUID(),
    text: 'New Text',
    x: 50,              // % from left
    y: 80,              // % from top
    fontSize: 32,
    fontFamily: 'Inter',
    color: '#ffffff',
    bgColor: 'transparent',
    bgOpacity: 0,
    bold: false,
    italic: false,
    shadow: true,
    animation: 'none',  // none | fadeIn | slideUp | typewriter
    startTime: 0,       // seconds relative to clip start
    endTime: null,      // null = full clip duration
    align: 'center',
    ...overrides,
  };
}

/**
 * Create a screen overlay object (color grade, vignette, etc.)
 */
export function createScreenOverlay(overrides = {}) {
  return {
    id: crypto.randomUUID(),
    type: 'color',      // color | vignette | blur | watermark | gradient
    color: '#000000',
    opacity: 0.3,
    blurAmount: 0,
    imageUrl: '',
    position: 'center',
    ...overrides,
  };
}

/**
 * Get the effective duration of a clip (after trim)
 */
export function getClipDuration(clip) {
  const raw = clip.duration || 0;
  const start = clip.startTrim || 0;
  const end = clip.endTrim !== null && clip.endTrim !== undefined ? clip.endTrim : raw;
  return Math.max(0, end - start);
}

/**
 * Get total timeline duration from an array of clips
 */
export function getTimelineDuration(clips) {
  return clips.reduce((sum, clip) => sum + getClipDuration(clip), 0);
}

/**
 * Reorder clips array (drag-and-drop result)
 */
export function reorderClips(clips, fromIndex, toIndex) {
  const reordered = [...clips];
  const [moved] = reordered.splice(fromIndex, 1);
  reordered.splice(toIndex, 0, moved);
  return reordered.map((c, i) => ({ ...c, order: i }));
}

/**
 * Duplicate a clip
 */
export function duplicateClip(clip) {
  return {
    ...clip,
    id: crypto.randomUUID(),
    title: `${clip.title} (copy)`,
    textOverlays: clip.textOverlays.map(o => ({ ...o, id: crypto.randomUUID() })),
    screenOverlays: clip.screenOverlays.map(o => ({ ...o, id: crypto.randomUUID() })),
  };
}

/**
 * Split a clip at a given time point (seconds from clip start)
 */
export function splitClip(clip, splitAt) {
  const raw = clip.duration || 0;
  const start = clip.startTrim || 0;
  const end = clip.endTrim ?? raw;
  const absoluteSplit = start + splitAt;

  if (absoluteSplit <= start || absoluteSplit >= end) return [clip];

  const firstHalf = {
    ...clip,
    id: crypto.randomUUID(),
    title: `${clip.title} (A)`,
    endTrim: absoluteSplit,
    textOverlays: [],
    screenOverlays: [],
  };

  const secondHalf = {
    ...duplicateClip(clip),
    title: `${clip.title} (B)`,
    startTrim: absoluteSplit,
    endTrim: end,
    fadeIn: 0,
  };

  return [firstHalf, secondHalf];
}

/**
 * Format seconds to HH:MM:SS:FF timecode
 */
export function toTimecode(seconds, fps = 30) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const f = Math.floor((seconds % 1) * fps);
  return [h, m, s, f].map(n => n.toString().padStart(2, '0')).join(':');
}

/**
 * Parse timecode string to seconds
 */
export function fromTimecode(tc, fps = 30) {
  const parts = tc.split(':').map(Number);
  if (parts.length === 4) {
    const [h, m, s, f] = parts;
    return h * 3600 + m * 60 + s + f / fps;
  }
  if (parts.length === 3) {
    const [h, m, s] = parts;
    return h * 3600 + m * 60 + s;
  }
  return 0;
}

export const FONTS = [
  'Inter', 'Roboto', 'Montserrat', 'Oswald', 'Playfair Display',
  'Impact', 'Arial Black', 'Courier New', 'Georgia', 'Bebas Neue'
];

export const ANIMATIONS = [
  { id: 'none', label: 'None' },
  { id: 'fadeIn', label: 'Fade In' },
  { id: 'slideUp', label: 'Slide Up' },
  { id: 'slideLeft', label: 'Slide Left' },
  { id: 'typewriter', label: 'Typewriter' },
  { id: 'bounce', label: 'Bounce' },
  { id: 'zoom', label: 'Zoom In' },
];
