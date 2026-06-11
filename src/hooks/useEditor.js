/**
 * useEditor — central state hook for the video timeline editor
 */

import { useState, useCallback, useRef } from 'react';
import {
  createClip, reorderClips, duplicateClip,
  splitClip, getClipDuration, getTimelineDuration
} from '../utils/editorHelpers.js';

export function useEditor(initialClips = []) {
  const [clips, setClips] = useState(initialClips.map((c, i) => createClip({ ...c, order: i })));
  const [selectedId, setSelectedId] = useState(null);
  const [clipboard, setClipboard] = useState(null);
  const [playhead, setPlayhead] = useState(0);
  const [history, setHistory] = useState([]);
  const [redoStack, setRedoStack] = useState([]);

  const saveHistory = useCallback((prevClips) => {
    setHistory(h => [...h.slice(-49), prevClips]);
    setRedoStack([]);
  }, []);

  const updateClips = useCallback((newClips, prev) => {
    saveHistory(prev || clips);
    setClips(newClips);
  }, [clips, saveHistory]);

  // --- UNDO / REDO ---
  const undo = useCallback(() => {
    if (!history.length) return;
    const prev = history[history.length - 1];
    setRedoStack(r => [...r, clips]);
    setHistory(h => h.slice(0, -1));
    setClips(prev);
  }, [history, clips]);

  const redo = useCallback(() => {
    if (!redoStack.length) return;
    const next = redoStack[redoStack.length - 1];
    setHistory(h => [...h, clips]);
    setRedoStack(r => r.slice(0, -1));
    setClips(next);
  }, [redoStack, clips]);

  // --- SELECTION ---
  const selectClip = useCallback((id) => setSelectedId(id), []);
  const deselectAll = useCallback(() => setSelectedId(null), []);
  const selectedClip = clips.find(c => c.id === selectedId) || null;

  // --- ADD / REMOVE ---
  const addClip = useCallback((clipData) => {
    const newClip = createClip({ ...clipData, order: clips.length });
    updateClips([...clips, newClip]);
  }, [clips, updateClips]);

  const removeClip = useCallback((id) => {
    updateClips(clips.filter(c => c.id !== id).map((c, i) => ({ ...c, order: i })));
    if (selectedId === id) setSelectedId(null);
  }, [clips, updateClips, selectedId]);

  // --- COPY / PASTE ---
  const copyClip = useCallback((id) => {
    const clip = clips.find(c => c.id === id);
    if (clip) setClipboard(clip);
  }, [clips]);

  const pasteClip = useCallback(() => {
    if (!clipboard) return;
    const pasted = duplicateClip(clipboard);
    pasted.order = clips.length;
    updateClips([...clips, pasted]);
    setSelectedId(pasted.id);
  }, [clipboard, clips, updateClips]);

  // --- REORDER ---
  const moveClip = useCallback((fromIndex, toIndex) => {
    updateClips(reorderClips(clips, fromIndex, toIndex));
  }, [clips, updateClips]);

  // --- TRIM ---
  const trimClip = useCallback((id, startTrim, endTrim) => {
    const prev = [...clips];
    setClips(clips.map(c => c.id === id ? { ...c, startTrim, endTrim } : c));
    saveHistory(prev);
  }, [clips, saveHistory]);

  // --- FADES ---
  const setFade = useCallback((id, { fadeIn, fadeOut }) => {
    const prev = [...clips];
    setClips(clips.map(c => c.id === id
      ? { ...c, fadeIn: fadeIn ?? c.fadeIn, fadeOut: fadeOut ?? c.fadeOut }
      : c
    ));
    saveHistory(prev);
  }, [clips, saveHistory]);

  // --- SPLIT ---
  const splitClipAt = useCallback((id, timeOffset) => {
    const clip = clips.find(c => c.id === id);
    if (!clip) return;
    const parts = splitClip(clip, timeOffset);
    const idx = clips.findIndex(c => c.id === id);
    const newClips = [
      ...clips.slice(0, idx),
      ...parts,
      ...clips.slice(idx + 1),
    ].map((c, i) => ({ ...c, order: i }));
    updateClips(newClips);
  }, [clips, updateClips]);

  // --- REPLACE ---
  const replaceClip = useCallback((id, newClipData) => {
    const prev = [...clips];
    setClips(clips.map(c => c.id === id
      ? createClip({ ...c, ...newClipData, id: c.id, order: c.order, textOverlays: c.textOverlays, screenOverlays: c.screenOverlays })
      : c
    ));
    saveHistory(prev);
  }, [clips, saveHistory]);

  // --- OVERLAYS ---
  const addTextOverlay = useCallback((clipId, overlay) => {
    const prev = [...clips];
    setClips(clips.map(c => c.id === clipId
      ? { ...c, textOverlays: [...(c.textOverlays || []), overlay] }
      : c
    ));
    saveHistory(prev);
  }, [clips, saveHistory]);

  const updateTextOverlay = useCallback((clipId, overlayId, changes) => {
    setClips(clips.map(c => c.id === clipId
      ? { ...c, textOverlays: c.textOverlays.map(o => o.id === overlayId ? { ...o, ...changes } : o) }
      : c
    ));
  }, [clips]);

  const removeTextOverlay = useCallback((clipId, overlayId) => {
    setClips(clips.map(c => c.id === clipId
      ? { ...c, textOverlays: c.textOverlays.filter(o => o.id !== overlayId) }
      : c
    ));
  }, [clips]);

  const addScreenOverlay = useCallback((clipId, overlay) => {
    setClips(clips.map(c => c.id === clipId
      ? { ...c, screenOverlays: [...(c.screenOverlays || []), overlay] }
      : c
    ));
  }, [clips]);

  const removeScreenOverlay = useCallback((clipId, overlayId) => {
    setClips(clips.map(c => c.id === clipId
      ? { ...c, screenOverlays: c.screenOverlays.filter(o => o.id !== overlayId) }
      : c
    ));
  }, [clips]);

  return {
    clips,
    selectedClip,
    selectedId,
    clipboard,
    playhead,
    setPlayhead,
    canUndo: history.length > 0,
    canRedo: redoStack.length > 0,
    totalDuration: getTimelineDuration(clips),
    // actions
    selectClip,
    deselectAll,
    addClip,
    removeClip,
    copyClip,
    pasteClip,
    moveClip,
    trimClip,
    setFade,
    splitClipAt,
    replaceClip,
    addTextOverlay,
    updateTextOverlay,
    removeTextOverlay,
    addScreenOverlay,
    removeScreenOverlay,
    undo,
    redo,
  };
}
