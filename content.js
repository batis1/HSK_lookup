let tooltipContainer = null;
let shadowRoot = null;
let debounceTimer = null;
let userSettings = {
    fontSize: 85,
    popupWidth: 275
};

// Load user settings
async function loadSettings() {
    try {
        const result = await chrome.storage.local.get(['hskSettings']);
        if (result.hskSettings) {
            userSettings = { ...userSettings, ...result.hskSettings };
        }
    } catch (error) {
        console.log('HSK Lookup: Error loading settings', error);
    }
}

// Load settings on initialization
loadSettings();

// Listen for settings updates
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === 'settingsUpdated') {
        loadSettings().then(() => {
            // Recreate tooltip with new settings if it exists
            if (tooltipContainer) {
                const existingPopup = shadowRoot.querySelector('.hsk-popup');
                if (existingPopup) {
                    applySettingsToPopup(existingPopup);
                }
            }
        });
    }
});

function createTooltip() {
    if (tooltipContainer) return;

    tooltipContainer = document.createElement('div');
    tooltipContainer.id = 'hsk-lookup-root';
    tooltipContainer.style.cssText = `
        position: absolute;
        z-index: 2147483647;
        pointer-events: none;
        transition: opacity 0.15s cubic-bezier(0.4, 0, 0.2, 1);
        opacity: 0;
        left: 0;
        top: 0;
        width: 0;
        height: 0;
    `;

    shadowRoot = tooltipContainer.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }
        :host {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
        }
        .hsk-popup {
            position: absolute;
            background: rgba(255, 255, 255, var(--popup-opacity, 0.85));
            backdrop-filter: blur(20px) saturate(180%);
            -webkit-backdrop-filter: blur(20px) saturate(180%);
            border: 1px solid rgba(255, 255, 255, calc(var(--popup-opacity, 0.85) * 0.35));
            border-radius: 16px;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12), 
                        0 2px 8px rgba(0, 0, 0, 0.08),
                        inset 0 1px 0 rgba(255, 255, 255, calc(var(--popup-opacity, 0.85) * 0.6));
            padding: 16px;
            min-width: 200px;
            max-width: var(--popup-width, 400px);
            width: var(--popup-width, 400px);
            max-height: 70vh;
            overflow-y: auto;
            pointer-events: auto;
            display: flex;
            flex-direction: column;
            gap: 12px;
            animation: slideUpFade 0.2s cubic-bezier(0.4, 0, 0.2, 1);
            z-index: 9999;
            font-size: var(--font-size, 100%);
        }
        .hsk-popup.compact-view {
            display: grid;
            gap: 8px;
            padding: 12px;
            width: auto;
            max-width: 90vw;
        }
        .hsk-popup::-webkit-scrollbar {
            width: 6px;
        }
        .hsk-popup::-webkit-scrollbar-track {
            background: transparent;
        }
        .hsk-popup::-webkit-scrollbar-thumb {
            background: rgba(0, 0, 0, 0.2);
            border-radius: 3px;
        }
        .hsk-popup::-webkit-scrollbar-thumb:hover {
            background: rgba(0, 0, 0, 0.3);
        }
        @keyframes slideUpFade {
            from { 
                transform: translateY(8px) scale(0.98); 
                opacity: 0; 
            }
            to { 
                transform: translateY(0) scale(1); 
                opacity: 1; 
            }
        }
        .word-card {
            background: rgba(255, 255, 255, var(--card-opacity, 0.6));
            backdrop-filter: blur(10px);
            border-radius: 12px;
            padding: 14px;
            border: 1px solid rgba(0, 0, 0, 0.06);
            transition: all 0.2s ease;
            position: relative;
            overflow: hidden;
        }
        .compact-view .word-card {
            padding: 10px;
            border-radius: 10px;
            min-width: 0;
            width: 100%;
        }
        .word-card:hover {
            transform: translateY(-1px);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }
        .word-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 10px;
            gap: 10px;
        }
        .compact-view .word-header {
            margin-bottom: 6px;
            gap: 8px;
        }
        .hanzi-container {
            display: flex;
            align-items: center;
            gap: 12px;
        }
        .hanzi {
            font-size: calc(28px * var(--font-size, 100%) / 100);
            font-weight: 600;
            color: #1a1a1a;
            line-height: 1.2;
            letter-spacing: 0.5px;
        }
        .compact-view .hanzi {
            font-size: calc(24px * var(--font-size, 100%) / 100);
        }
        .badge {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            padding: 4px 10px;
            border-radius: 12px;
            color: white;
            font-size: calc(11px * var(--font-size, 100%) / 100);
            font-weight: 600;
            letter-spacing: 0.3px;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15);
            min-width: 50px;
        }
        .pinyin {
            font-size: calc(15px * var(--font-size, 100%) / 100);
            color: #666;
            font-weight: 500;
            letter-spacing: 1px;
        }
        .compact-view .pinyin {
            font-size: calc(13px * var(--font-size, 100%) / 100);
        }
        .word-info {
            display: flex;
            flex-direction: column;
            gap: 6px;
        }
        .part-of-speech {
            display: inline-block;
            font-size: calc(11px * var(--font-size, 100%) / 100);
            color: #888;
            font-style: italic;
            margin-left: 6px;
        }
        .english {
            font-size: calc(14px * var(--font-size, 100%) / 100);
            color: #444;
            line-height: 1.5;
            word-break: break-word;
        }
        .compact-view .english {
            font-size: calc(12px * var(--font-size, 100%) / 100);
            line-height: 1.4;
        }
        .example-section {
            margin-top: 10px;
            padding-top: 10px;
            border-top: 1px solid rgba(0, 0, 0, 0.08);
        }
        .example-chinese {
            font-size: calc(14px * var(--font-size, 100%) / 100);
            color: #333;
            margin-bottom: 4px;
            font-weight: 500;
        }
        .example-pinyin {
            font-size: calc(12px * var(--font-size, 100%) / 100);
            color: #666;
            margin-bottom: 4px;
            letter-spacing: 0.5px;
        }
        .example-english {
            font-size: calc(12px * var(--font-size, 100%) / 100);
            color: #777;
            font-style: italic;
        }
        .empty-state {
            text-align: center;
            padding: 20px;
            color: #999;
            font-size: 14px;
        }
    `;
    shadowRoot.appendChild(style);

    document.body.appendChild(tooltipContainer);
}

// Apply settings to popup element
function applySettingsToPopup(popup) {
    popup.style.setProperty('--font-size', `${userSettings.fontSize}%`);
    popup.style.setProperty('--popup-width', `${userSettings.popupWidth}px`);
    
    // Convert transparency percentage (0-100) to opacity (0-1)
    // Fixed transparency at 85%
    const popupOpacity = 0.85;
    // Card opacity is slightly less than popup opacity for layered effect
    const cardOpacity = Math.max(0, popupOpacity * 0.7);
    
    popup.style.setProperty('--popup-opacity', popupOpacity);
    popup.style.setProperty('--card-opacity', cardOpacity);
}

async function showTooltip(x, y, matches) {
    // Ensure settings are loaded
    await loadSettings();
    
    if (!tooltipContainer) createTooltip();

    // Clear previous content
    const existingPopup = shadowRoot.querySelector('.hsk-popup');
    if (existingPopup) existingPopup.remove();

    if (!matches || matches.length === 0) {
        tooltipContainer.style.opacity = '0';
        return;
    }

    const popup = document.createElement('div');
    popup.className = 'hsk-popup';
    
    // Check if we should show simplified view (more than 3 words)
    const isSimplifiedView = matches.length > 3;
    
    // Apply base settings (font size, opacity) to all views
    popup.style.setProperty('--font-size', `${userSettings.fontSize}%`);
    
    // Fixed transparency at 85%
    const popupOpacity = 0.85;
    const cardOpacity = Math.max(0, popupOpacity * 0.7);
    popup.style.setProperty('--popup-opacity', popupOpacity);
    popup.style.setProperty('--card-opacity', cardOpacity);
    
    // Add compact view class and adjust width for many words
    if (isSimplifiedView) {
        popup.classList.add('compact-view');
        // Calculate optimal number of columns based on word count
        // Try to create a balanced grid (prefer wider than tall)
        let columns;
        if (matches.length <= 3) {
            columns = matches.length;
        } else if (matches.length <= 6) {
            columns = 3;
        } else if (matches.length <= 9) {
            columns = 3;
        } else if (matches.length <= 12) {
            columns = 4;
        } else if (matches.length <= 16) {
            columns = 4;
        } else {
            // For many words, calculate based on square root but cap at 5
            columns = Math.min(Math.ceil(Math.sqrt(matches.length * 1.2)), 5);
        }
        
        // Set grid template columns to use fixed number of columns
        popup.style.gridTemplateColumns = `repeat(${columns}, 1fr)`;
        
        // Calculate width: each card ~180-200px + gaps + padding
        const cardWidth = 180;
        const gap = 8;
        const padding = 24;
        const calculatedWidth = columns * cardWidth + (columns - 1) * gap + padding;
        const maxWidth = Math.min(calculatedWidth, window.innerWidth * 0.9);
        popup.style.setProperty('--popup-width', `${maxWidth}px`);
        popup.style.width = `${maxWidth}px`;
    } else {
        // Apply user width setting for normal view
        popup.style.setProperty('--popup-width', `${userSettings.popupWidth}px`);
    }

    matches.forEach(match => {
        const card = document.createElement('div');
        card.className = 'word-card';
        card.style.borderColor = match.borderColor || 'rgba(0, 0, 0, 0.06)';
        // Use CSS variable for transparency, but allow custom bgColor if provided
        if (match.bgColor) {
            // Fixed transparency at 85% for cards (slightly less opaque)
            const opacity = 0.85 * 0.8; // Slightly less opaque for cards
            const rgb = match.bgColor.replace('#', '');
            const r = parseInt(rgb.substring(0, 2), 16);
            const g = parseInt(rgb.substring(2, 4), 16);
            const b = parseInt(rgb.substring(4, 6), 16);
            card.style.backgroundColor = `rgba(${r}, ${g}, ${b}, ${opacity})`;
        }
        // Otherwise, the CSS variable will handle the background

        const header = document.createElement('div');
        header.className = 'word-header';

        const hanziContainer = document.createElement('div');
        hanziContainer.className = 'hanzi-container';

        const hanzi = document.createElement('span');
        hanzi.className = 'hanzi';
        hanzi.textContent = match.hanzi;
        hanziContainer.appendChild(hanzi);

        // Only show part of speech if not in simplified view
        if (!isSimplifiedView && match.part_of_speech) {
            const pos = document.createElement('span');
            pos.className = 'part-of-speech';
            pos.textContent = `(${match.part_of_speech})`;
            hanziContainer.appendChild(pos);
        }

        const badge = document.createElement('span');
        badge.className = 'badge';
        // Show just the number when in simplified view (many words)
        badge.textContent = isSimplifiedView ? `${match.level}` : `HSK ${match.level}`;
        badge.style.backgroundColor = match.color || '#999';

        const pinyin = document.createElement('span');
        pinyin.className = 'pinyin';
        pinyin.textContent = match.pinyin || '';

        header.appendChild(hanziContainer);
        header.appendChild(badge);

        const info = document.createElement('div');
        info.className = 'word-info';

        info.appendChild(pinyin);

        if (match.english) {
            const english = document.createElement('div');
            english.className = 'english';
            english.textContent = match.english;
            info.appendChild(english);
        }

        // Only show example sentences if not in simplified view
        if (!isSimplifiedView && match.example_sentence) {
            const example = document.createElement('div');
            example.className = 'example-section';

            if (match.example_sentence.chinese) {
                const chinese = document.createElement('div');
                chinese.className = 'example-chinese';
                chinese.textContent = match.example_sentence.chinese;
                example.appendChild(chinese);
            }

            if (match.example_sentence.pinyin) {
                const pinyinEx = document.createElement('div');
                pinyinEx.className = 'example-pinyin';
                pinyinEx.textContent = match.example_sentence.pinyin;
                example.appendChild(pinyinEx);
            }

            if (match.example_sentence.english) {
                const englishEx = document.createElement('div');
                englishEx.className = 'example-english';
                englishEx.textContent = match.example_sentence.english;
                example.appendChild(englishEx);
            }

            info.appendChild(example);
        }

        card.appendChild(header);
        card.appendChild(info);
        popup.appendChild(card);
    });

    shadowRoot.appendChild(popup);
    tooltipContainer.style.opacity = '1';

    // Smart positioning - ensure it stays on screen
    requestAnimationFrame(() => {
        const rect = popup.getBoundingClientRect();
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        const scrollX = window.pageXOffset || document.documentElement.scrollLeft;
        const scrollY = window.pageYOffset || document.documentElement.scrollTop;

        let top = y + 15;
        let left = x;

        // Adjust horizontal position
        if (left + rect.width > viewportWidth) {
            left = Math.max(10, viewportWidth - rect.width - 10);
        }
        if (left < 10) {
            left = 10;
        }

        // Adjust vertical position
        if (top + rect.height > viewportHeight) {
            top = Math.max(10, y - rect.height - 15);
        }
        if (top < 10) {
            top = 10;
        }

        popup.style.left = `${left + scrollX}px`;
        popup.style.top = `${top + scrollY}px`;
    });
}

function hideTooltip() {
    if (tooltipContainer) {
        tooltipContainer.style.opacity = '0';
        setTimeout(() => {
            const popup = shadowRoot.querySelector('.hsk-popup');
            if (popup && tooltipContainer.style.opacity === '0') {
                popup.remove();
            }
        }, 150);
    }
}

// Debounced selection handler for performance
function handleSelection(e) {
    // Clear previous timer
    if (debounceTimer) {
        clearTimeout(debounceTimer);
    }

    // Check if clicking inside our tooltip
    if (tooltipContainer) {
        const path = e.composedPath();
        if (path.includes(tooltipContainer)) return;
    }

    debounceTimer = setTimeout(() => {
        const selection = window.getSelection();
        const text = selection.toString().trim();

        // Check if contains Chinese characters
        if (text && /[\u4e00-\u9fa5]/.test(text)) {
            const x = e.clientX;
            const y = e.clientY;

            try {
                chrome.runtime.sendMessage({
                    type: 'lookup',
                    text: text,
                    version: '2.0' // Default to 2.0, can be made configurable
                }, (response) => {
                    if (chrome.runtime.lastError) {
                        return;
                    }
                    if (response && response.matches && response.matches.length > 0) {
                        showTooltip(x, y, response.matches);
                    } else {
                        hideTooltip();
                    }
                });
            } catch (err) {
                console.log('HSK Lookup: Error', err);
            }
        } else {
            hideTooltip();
        }
    }, 50); // Small debounce for performance
}

// Selection Handling - optimized
document.addEventListener('mouseup', handleSelection);

// Hide on click outside
document.addEventListener('mousedown', (e) => {
    if (tooltipContainer) {
        const path = e.composedPath();
        if (!path.includes(tooltipContainer)) {
            hideTooltip();
        }
    }
});

// Hide on scroll
let scrollTimer = null;
window.addEventListener('scroll', () => {
    if (scrollTimer) clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
        hideTooltip();
    }, 100);
}, { passive: true });

