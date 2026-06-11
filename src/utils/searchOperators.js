/**
 * Search Operator Parser & Enhancer
 * Parses natural language + operator syntax into structured query objects
 */

export const OPERATORS = {
  site: { key: 'site', description: 'Limit search to a specific source/site', example: 'site:archive.org' },
  filetype: { key: 'filetype', description: 'Filter by file format', example: 'filetype:mp4' },
  intitle: { key: 'intitle', description: 'Match keyword in video title', example: 'intitle:sunset' },
  duration: { key: 'duration', description: 'Filter by duration in seconds (use > < =)', example: 'duration:>60' },
  resolution: { key: 'resolution', description: 'Filter by resolution (480, 720, 1080, 4k)', example: 'resolution:1080' },
  before: { key: 'before', description: 'Videos uploaded before date', example: 'before:2024-01-01' },
  after: { key: 'after', description: 'Videos uploaded after date', example: 'after:2020-01-01' },
  license: { key: 'license', description: 'Filter by license type', example: 'license:free' },
  category: { key: 'category', description: 'Filter by user-defined category', example: 'category:sports' },
  fps: { key: 'fps', description: 'Filter by frames per second', example: 'fps:60' },
  source: { key: 'source', description: 'Specific video source', example: 'source:pixabay' },
  OR: { key: 'OR', description: 'Logical OR between terms', example: 'sunset OR sunrise' },
  AND: { key: 'AND', description: 'Logical AND between terms (default)', example: 'nature AND wildlife' },
  NOT: { key: 'NOT', description: 'Exclude term from results', example: 'nature NOT ocean' },
};

export const VIDEO_SOURCES = [
  { id: 'pixabay', name: 'Pixabay', baseUrl: 'https://pixabay.com/videos/', free: true },
  { id: 'pexels', name: 'Pexels', baseUrl: 'https://www.pexels.com/videos/', free: true },
  { id: 'archive', name: 'Internet Archive', baseUrl: 'https://archive.org/', free: true },
  { id: 'coverr', name: 'Coverr', baseUrl: 'https://coverr.co/', free: true },
  { id: 'videvo', name: 'Videvo', baseUrl: 'https://www.videvo.net/', free: true },
  { id: 'mixkit', name: 'Mixkit', baseUrl: 'https://mixkit.co/free-stock-video/', free: true },
];

export const DEFAULT_CATEGORIES = [
  'Sports', 'Nature', 'Gaming', 'News', 'Music', 'Travel',
  'Technology', 'Food', 'Fitness', 'Wildlife', 'Urban', 'Abstract',
  'Comedy', 'Education', 'Fashion', 'Science', 'Custom'
];

/**
 * Parse a raw search string with operators into a structured query object
 * @param {string} rawQuery
 * @returns {object} parsedQuery
 */
export function parseSearchQuery(rawQuery) {
  const result = {
    raw: rawQuery,
    keywords: [],
    operators: {},
    logic: 'AND',
    sources: [],
  };

  if (!rawQuery || !rawQuery.trim()) return result;

  let remaining = rawQuery;

  // Extract operator:value pairs
  const operatorRegex = /(\w+):([^\s"]+|"[^"]+")/g;
  let match;
  while ((match = operatorRegex.exec(rawQuery)) !== null) {
    const [full, op, val] = match;
    const cleanVal = val.replace(/^"|"$/g, '');
    if (OPERATORS[op]) {
      result.operators[op] = cleanVal;
      remaining = remaining.replace(full, '').trim();
    }
  }

  // Detect logic operators
  if (/\bOR\b/.test(remaining)) result.logic = 'OR';
  if (/\bNOT\b/.test(remaining)) result.excludes = remaining.match(/NOT\s+(\w+)/g)?.map(s => s.replace('NOT ', ''));

  // Clean up remaining keywords
  result.keywords = remaining
    .replace(/\b(AND|OR|NOT)\b/g, '')
    .split(/\s+/)
    .filter(k => k.length > 0);

  // Determine sources
  if (result.operators.site) {
    result.sources = VIDEO_SOURCES.filter(s => result.operators.site.includes(s.id));
  } else if (result.operators.source) {
    result.sources = VIDEO_SOURCES.filter(s => s.id === result.operators.source);
  }
  if (!result.sources.length) result.sources = [...VIDEO_SOURCES];

  return result;
}

/**
 * Build an enhanced search URL for a given source
 */
export function buildSearchUrl(source, parsedQuery) {
  const q = parsedQuery.keywords.join('+');
  switch (source.id) {
    case 'pixabay':
      return `https://pixabay.com/api/videos/?key=PIXABAY_KEY&q=${q}&per_page=20`;
    case 'pexels':
      return `https://api.pexels.com/videos/search?query=${q}&per_page=20`;
    case 'archive':
      return `https://archive.org/advancedsearch.php?q=${q}&mediatype=movies&output=json&rows=20`;
    default:
      return `${source.baseUrl}search?q=${q}`;
  }
}

/**
 * Format duration in seconds to MM:SS
 */
export function formatDuration(seconds) {
  if (!seconds) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Suggest operator enhancements based on a plain query
 */
export function suggestOperators(query) {
  const suggestions = [];
  const lower = query.toLowerCase();

  if (!query.includes('duration:')) suggestions.push({ op: 'duration:', hint: 'e.g. duration:>30 for clips over 30s' });
  if (!query.includes('resolution:')) suggestions.push({ op: 'resolution:', hint: 'e.g. resolution:1080 for HD' });
  if (!query.includes('license:')) suggestions.push({ op: 'license:free', hint: 'Filter to free/CC licensed videos' });
  if (!query.includes('filetype:')) suggestions.push({ op: 'filetype:mp4', hint: 'Get downloadable MP4 files' });
  if (lower.includes('before') || lower.includes('after')) {
    suggestions.push({ op: 'before: / after:', hint: 'Use date operators e.g. after:2022-01-01' });
  }
  return suggestions;
}
