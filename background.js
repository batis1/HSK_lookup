// Cache variables for ultra-fast lookup
let hskData = null;
let lookupMap2 = null; // HSK 2.0 lookup map
let lookupMap3 = null; // HSK 3.0 lookup map
let defaultVersion = '2.0';
const API_URL = 'https://whsk-backend-git-main-batis1s-projects.vercel.app/hsk-words?combined=true';

// Color schemes matching user's design
const getColorByLevel = (level, version) => {
  const colors = {
    "2.0": {
      1: '#FF8A8A', 2: '#4CAF50', 3: '#3F51B5',
      4: '#FF9800', 5: '#9C27B0', 6: '#00BCD4'
    },
    "3.0": {
      1: '#FF8A8A', 2: '#4CAF50', 3: '#3F51B5',
      4: '#FF9800', 5: '#9C27B0', 6: '#00BCD4',
      7: '#607D8B'
    }
  };
  return colors[version]?.[level] || '#757575';
};

const getBgColorByLevel = (level, version) => {
  const colors = {
    "2.0": {
      1: '#FFF1F1', 2: '#F1F8E9', 3: '#E8EAF6',
      4: '#FFF3E0', 5: '#F3E5F5', 6: '#E0F7FA'
    },
    "3.0": {
      1: '#FFF1F1', 2: '#F1F8E9', 3: '#E8EAF6',
      4: '#FFF3E0', 5: '#F3E5F5', 6: '#E0F7FA',
      7: '#ECEFF1'
    }
  };
  return colors[version]?.[level] || '#F5F5F5';
};

const getBorderColorByLevel = (level, version) => {
  const colors = {
    "2.0": {
      1: '#FFD1D1', 2: '#C5E1A5', 3: '#C5CAE9',
      4: '#FFE0B2', 5: '#E1BEE7', 6: '#B2EBF2'
    },
    "3.0": {
      1: '#FFD1D1', 2: '#C5E1A5', 3: '#C5CAE9',
      4: '#FFE0B2', 5: '#E1BEE7', 6: '#B2EBF2',
      7: '#CFD8DC'
    }
  };
  return colors[version]?.[level] || '#E0E0E0';
};

// Initialize on install and startup
chrome.runtime.onInstalled.addListener(() => {
  fetchAndCacheData();
});

chrome.runtime.onStartup.addListener(() => {
  ensureDataLoaded();
});

// Handle messages
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'lookup') {
    handleLookup(request.text, request.version || defaultVersion).then(sendResponse);
    return true; // Required for async response
  }
  if (request.type === 'retry_fetch') {
    fetchAndCacheData().then((success) => sendResponse({ success }));
    return true;
  }
  if (request.type === 'set_version') {
    defaultVersion = request.version || '2.0';
    sendResponse({ success: true });
    return false;
  }
});

async function fetchAndCacheData() {
  try {
    const response = await fetch(API_URL);
    const json = await response.json();

    if (json.status === 'success' && json.data) {
      await chrome.storage.local.set({
        hskDictionary: json.data,
        lastUpdated: Date.now()
      });
      hskData = json.data;
      buildLookupMaps();
      console.log('HSK data fetched and cached successfully.');
      return true;
    }
  } catch (err) {
    console.error('Failed to fetch HSK data:', err);
    return false;
  }
}

async function ensureDataLoaded() {
  if ((lookupMap2 || lookupMap3) && hskData) return;

  const result = await chrome.storage.local.get(['hskDictionary']);
  if (result.hskDictionary) {
    hskData = result.hskDictionary;
    buildLookupMaps();
  } else {
    await fetchAndCacheData();
  }
}

// Build separate lookup maps for each version for faster access
function buildLookupMaps() {
  if (!hskData) return;

  lookupMap2 = new Map();
  lookupMap3 = new Map();

  // Helper to add words to specific map
  const addWords = (words, version, targetMap) => {
    if (!words) return;
    words.forEach(word => {
      if (!word || !word.hanzi) return;

      if (!targetMap.has(word.hanzi)) {
        targetMap.set(word.hanzi, []);
      }

      const existing = targetMap.get(word.hanzi);
      // Avoid exact duplicates
      const isDuplicate = existing.some(w =>
        w.level === word.level &&
        w.pinyin === word.pinyin
      );

      if (!isDuplicate) {
        existing.push({
          ...word,
          version,
          color: getColorByLevel(word.level, version),
          bgColor: getBgColorByLevel(word.level, version),
          borderColor: getBorderColorByLevel(word.level, version)
        });
      }
    });
  };

  // Build separate maps for each version
  addWords(hskData['2.0'], '2.0', lookupMap2);
  addWords(hskData['3.0'], '3.0', lookupMap3);
}

// Ultra-fast lookup with optimized algorithm
async function handleLookup(text, version = '2.0') {
  await ensureDataLoaded();

  const lookupMap = version === '2.0' ? lookupMap2 : lookupMap3;
  if (!lookupMap) return { matches: [] };

  if (!text || text.trim().length === 0) return { matches: [] };

  const matches = [];
  const uniqueMatches = new Map(); // Prevent duplicates
  let remainingText = text.trim();
  let position = 0;

  // Optimized greedy matching: try longest matches first (up to 4 chars)
  while (remainingText.length > 0) {
    let matched = false;

    // Try 4, 3, 2, 1 character matches
    for (let len = Math.min(4, remainingText.length); len > 0; len--) {
      const chunk = remainingText.slice(0, len);

      if (lookupMap.has(chunk)) {
        const wordMatches = lookupMap.get(chunk);
        // Get the best match (lowest HSK level)
        const bestMatch = wordMatches.sort((a, b) => a.level - b.level)[0];

        // Only add if not already matched at this position
        if (!uniqueMatches.has(chunk)) {
          uniqueMatches.set(chunk, {
            ...bestMatch,
            position,
            length: chunk.length,
            allMatches: wordMatches
          });
        }

        remainingText = remainingText.slice(len);
        position += len;
        matched = true;
        break;
      }
    }

    if (!matched) {
      // Skip non-matching character
      remainingText = remainingText.slice(1);
      position += 1;
    }
  }

  // Convert to array and sort by position
  const result = Array.from(uniqueMatches.values())
    .sort((a, b) => a.position - b.position);

  return { matches: result };
}

