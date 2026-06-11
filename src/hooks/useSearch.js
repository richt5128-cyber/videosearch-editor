/**
 * useSearch — search state hook with operator support and history
 */

import { useState, useCallback } from 'react';
import { searchVideos } from '../api/videoSearch.js';
import { parseSearchQuery, suggestOperators, DEFAULT_CATEGORIES } from '../utils/searchOperators.js';

export function useSearch() {
  const [query, setQuery] = useState('');
  const [parsedQuery, setParsedQuery] = useState(null);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [activeSources, setActiveSources] = useState(['pixabay', 'pexels', 'archive']);
  const [activeCategory, setActiveCategory] = useState('');
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [searchHistory, setSearchHistory] = useState([]);
  const [sortBy, setSortBy] = useState('relevance'); // relevance | duration | resolution | downloads

  const search = useCallback(async (rawQuery, sourcesOverride) => {
    const q = rawQuery || query;
    if (!q.trim()) return;

    setLoading(true);
    setError(null);

    // Parse and show operator suggestions
    const parsed = parseSearchQuery(q);
    if (activeCategory) parsed.operators.category = activeCategory;
    setParsedQuery(parsed);
    setSuggestions(suggestOperators(q));

    try {
      const sources = sourcesOverride || activeSources;
      const { results: found, total } = await searchVideos(q, sources);

      // Sort results
      const sorted = sortResults(found, sortBy);
      setResults(sorted);

      // Save to history
      setSearchHistory(h => [
        { query: q, operators: parsed.operators, timestamp: Date.now(), resultsCount: total },
        ...h.filter(item => item.query !== q).slice(0, 49),
      ]);
    } catch (e) {
      setError('Search failed. Please check your API keys and try again.');
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [query, activeSources, activeCategory, sortBy]);

  const sortResults = (results, by) => {
    switch (by) {
      case 'duration':
        return [...results].sort((a, b) => (b.duration || 0) - (a.duration || 0));
      case 'resolution':
        return [...results].sort((a, b) => (b.resolution || 0) - (a.resolution || 0));
      case 'downloads':
        return [...results].sort((a, b) => (b.views || 0) - (a.views || 0));
      default:
        return results;
    }
  };

  const addOperator = useCallback((op, value) => {
    const hasOp = query.includes(`${op}:`);
    if (hasOp) {
      setQuery(query.replace(new RegExp(`${op}:[^\\s]+`), `${op}:${value}`));
    } else {
      setQuery(prev => `${prev} ${op}:${value}`.trim());
    }
  }, [query]);

  const addCategory = useCallback((cat) => {
    setActiveCategory(cat);
    addOperator('category', cat.toLowerCase());
  }, [addOperator]);

  const addCustomCategory = useCallback((cat) => {
    if (!categories.includes(cat)) {
      setCategories(prev => [...prev, cat]);
    }
    addCategory(cat);
  }, [categories, addCategory]);

  const clearSearch = useCallback(() => {
    setQuery('');
    setResults([]);
    setParsedQuery(null);
    setSuggestions([]);
    setActiveCategory('');
  }, []);

  return {
    query,
    setQuery,
    parsedQuery,
    results,
    loading,
    error,
    suggestions,
    activeSources,
    setActiveSources,
    activeCategory,
    categories,
    searchHistory,
    sortBy,
    setSortBy,
    search,
    addOperator,
    addCategory,
    addCustomCategory,
    clearSearch,
  };
}
