# 改进的权限说明文本 - 用于Chrome Web Store

## Host Permission Justification（主机权限说明）

**当前文本（360字符）：**
```
Host permissions are required so the extension can read the specific text that the user highlights on web pages.

The selected text is used only to perform a dictionary-style lookup and display HSK information in a popup.

The extension does not read the rest of the page, does not track browsing history, and does not collect or store any other website content.
```

**改进版本（更详细，约500字符）：**
```
Host permissions (http://*/* and https://*/*) are required because this extension's core functionality is to automatically detect when users select Chinese text on ANY webpage and instantly display HSK vocabulary information.

Why broad permissions are necessary:
- Users may read Chinese content on any website (news sites, learning platforms, social media, blogs, etc.)
- The extension must inject a content script to listen for text selection events
- We cannot predict which sites users will visit

What we actually do:
- ONLY listen for mouseup events when users actively select text
- ONLY process text that contains Chinese characters (filtered by regex)
- NEVER read other page content, DOM elements, or page data
- NEVER track browsing history, visited URLs, or user behavior
- NEVER collect, store, or transmit any website content or user data

All processing happens locally in the user's browser. Selected text is used only for dictionary lookup and is never stored or transmitted.
```

**精简版本（如果字符限制严格，约400字符）：**
```
Host permissions are required because users may read Chinese content on any website (news, social media, learning platforms, blogs, etc.), and the extension must automatically detect text selections across all sites.

What we do:
- ONLY listen for text selection events (mouseup) when users actively select text
- ONLY process text containing Chinese characters (regex filtered)
- NEVER read other page content, DOM, or page data
- NEVER track browsing history or collect any website content
- All processing is local - selected text is used only for dictionary lookup and never stored or transmitted

This is functionally different from activeTab, which requires users to click the extension icon first. Our extension provides instant, automatic responses for seamless learning.
```

## Single Purpose Description（单一目的说明）

**当前文本（224字符）：**
```
This extension has a single, narrow purpose: to show HSK vocabulary information (HSK level, pinyin, English meaning, part of speech, and example sentences) for any Chinese text that the user selects while browsing web pages.
```

**改进版本（更清晰，约300字符）：**
```
This extension has a single, narrow purpose: to instantly display HSK vocabulary information (HSK level, pinyin, English meaning, part of speech, and example sentences) when users select Chinese text on any webpage. 

The extension automatically detects text selections containing Chinese characters and shows a floating popup with complete vocabulary details. It does not modify web pages, collect data, or perform any other functions beyond this vocabulary lookup feature.
```

## Storage Justification（存储权限说明）

**当前文本（312字符）：**
```
Storage is used only to:

• cache recent HSK lookup results locally to improve speed and reduce API calls, and

• save user preferences such as popup size, font size, and selected HSK version.

All data is stored only in the user's browser (chrome.storage) and is never used for tracking, profiling, or advertising.
```

**改进版本（更详细，约400字符）：**
```
Storage permission is used exclusively for:

1. Caching HSK vocabulary data locally (downloaded once during installation) to enable instant lookups without repeated API calls
2. Storing user preferences: popup width, font size, selected HSK version (2.0 or 3.0), and display settings

All data is stored only in the user's browser using chrome.storage.local. We do NOT:
- Store user browsing history or visited URLs
- Store selected text or page content
- Track user behavior or create user profiles
- Use data for advertising, analytics, or any purpose beyond the extension's single function

The storage is completely local and private to each user's browser.
```

