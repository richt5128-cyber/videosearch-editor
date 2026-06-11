/**
 * Video Search API Integration Layer
 * Handles multi-source search with operator support
 */

import { parseSearchQuery, buildSearchUrl } from '../utils/searchOperators.js';

const PIXABAY_API_KEY = import.meta.env.VITE_PIXABAY_API_KEY || '';
const PEXELS_API_KEY = import.meta.env.VITE_PEXELS_API_KEY || '';

/**
 * Search Pixabay for free videos
 */
export async function searchPixabay(keywords, options = {}) {
  const q = encodeURIComponent(keywords.join(' '));
  const perPage = options.perPage || 20;
  const url = `https://pixabay.com/api/videos/?key=${PIXABAY_API_KEY}&q=${q}&per_page=${perPage}&video_type=all`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    return (data.hits || []).map(v => ({
      id: `pixabay-${v.id}`,
      title: v.tags,
      source: 'pixabay',
      thumbnail: v.videos?.small?.thumbnail || v.userImageURL,
      downloadUrl: v.videos?.medium?.url || v.videos?.small?.url,
      duration: v.duration,
      resolution: v.videos?.large?.height || 720,
      views: v.views,
      downloads: v.downloads,
      license: 'Pixabay License (Free)',
      author: v.user,
      url: `https://pixabay.com/videos/${v.id}`,
      tags: v.tags.split(', '),
      width: v.videos?.large?.width,
      height: v.videos?.large?.height,
    }));
  } catch (e) {
    console.error('Pixabay search error:', e);
    return [];
  }
}

/**
 * Search Pexels for free videos
 */
export async function searchPexels(keywords, options = {}) {
  const q = encodeURIComponent(keywords.join(' '));
  const perPage = options.perPage || 20;
  const url = `https://api.pexels.com/videos/search?query=${q}&per_page=${perPage}`;

  try {
    const res = await fetch(url, {
      headers: { Authorization: PEXELS_API_KEY }
    });
    const data = await res.json();
    return (data.videos || []).map(v => {
      const bestFile = v.video_files?.find(f => f.quality === 'hd') || v.video_files?.[0];
      return {
        id: `pexels-${v.id}`,
        title: v.url.split('/').filter(Boolean).pop()?.replace(/-/g, ' ') || 'Pexels Video',
        source: 'pexels',
        thumbnail: v.image,
        downloadUrl: bestFile?.link,
        duration: v.duration,
        resolution: bestFile?.height || 720,
        views: 0,
        license: 'Pexels License (Free)',
        author: v.user?.name,
        url: v.url,
        tags: [],
        width: bestFile?.width,
        height: bestFile?.height,
      };
    });
  } catch (e) {
    console.error('Pexels search error:', e);
    return [];
  }
}

/**
 * Search Internet Archive for free videos
 */
export async function searchArchive(keywords, options = {}) {
  const q = encodeURIComponent(keywords.join(' AND '));
  const rows = options.perPage || 20;
  const url = `https://archive.org/advancedsearch.php?q=${q}&fl[]=identifier,title,description,downloads,avg_rating,mediatype&mediatype=movies&output=json&rows=${rows}&sort[]=downloads+desc`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    return (data.response?.docs || []).map(v => ({
      id: `archive-${v.identifier}`,
      title: v.title,
      source: 'archive',
      thumbnail: `https://archive.org/services/img/${v.identifier}`,
      downloadUrl: `https://archive.org/download/${v.identifier}`,
      duration: null,
      resolution: null,
      views: v.downloads,
      license: 'Public Domain / Creative Commons',
      author: '',
      url: `https://archive.org/details/${v.identifier}`,
      tags: [],
      description: v.description,
    }));
  } catch (e) {
    console.error('Archive search error:', e);
    return [];
  }
}

/**
 * Apply operator filters to a result set
 */
export function applyFilters(results, parsedQuery) {
  const { operators } = parsedQuery;
  return results.filter(v => {
    // Duration filter
    if (operators.duration && v.duration) {
      const op = operators.duration[0];
      const val = parseFloat(operators.duration.slice(1));
      if (op === '>' && v.duration <= val) return false;
      if (op === '<' && v.duration >= val) return false;
      if (op === '=' && v.duration !== val) return false;
    }
    // Resolution filter
    if (operators.resolution && v.resolution) {
      const target = parseInt(operators.resolution);
      if (v.resolution < target - 100) return false;
    }
    // Source filter
    if (operators.source && v.source !== operators.source) return false;
    // Category filter (by tags)
    if (operators.category) {
      const cat = operators.category.toLowerCase();
      const inTags = v.tags?.some(t => t.toLowerCase().includes(cat));
      const inTitle = v.title?.toLowerCase().includes(cat);
      if (!inTags && !inTitle) return false;
    }
    return true;
  });
}

/**
 * Main search function — queries all enabled sources in parallel
 */
export async function searchVideos(rawQuery, activeSources = ['pixabay', 'pexels', 'archive']) {
  const parsed = parseSearchQuery(rawQuery);

  const searchPromises = [];
  if (activeSources.includes('pixabay')) searchPromises.push(searchPixabay(parsed.keywords));
  if (activeSources.includes('pexels')) searchPromises.push(searchPexels(parsed.keywords));
  if (activeSources.includes('archive')) searchPromises.push(searchArchive(parsed.keywords));

  const resultArrays = await Promise.allSettled(searchPromises);
  let allResults = resultArrays
    .filter(r => r.status === 'fulfilled')
    .flatMap(r => r.value);

  // Apply operator filters
  allResults = applyFilters(allResults, parsed);

  return { results: allResults, parsed, total: allResults.length };
}
