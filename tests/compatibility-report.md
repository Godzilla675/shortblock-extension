# ShortBlock — Cross-Browser Compatibility Report

**Extension Version:** 1.0.0  
**Manifest Version:** 3  
**Date:** 2025-07-17  
**Tested Against:** Static analysis of all source files

---

## 1. Browser Compatibility Matrix

| Feature / API                        | Chrome 105+ | Edge 105+ | Brave 1.45+ | Opera 91+ | Vivaldi 5.5+ |
|--------------------------------------|:-----------:|:---------:|:-----------:|:---------:|:-------------:|
| Manifest V3                          | ✅          | ✅        | ✅          | ✅        | ✅            |
| `chrome.storage.sync`               | ✅          | ✅        | ✅          | ✅        | ✅            |
| `chrome.action` (badge)             | ✅          | ✅        | ✅          | ✅        | ✅            |
| `chrome.tabs.query/sendMessage`     | ✅          | ✅        | ✅          | ✅        | ✅            |
| `chrome.runtime.onMessage`          | ✅          | ✅        | ✅          | ✅        | ✅            |
| `chrome.runtime.onInstalled`        | ✅          | ✅        | ✅          | ✅        | ✅            |
| Service Worker background           | ✅          | ✅        | ✅          | ✅        | ✅            |
| CSS `:has()` selector               | ✅          | ✅        | ✅          | ✅        | ✅            |
| CSS `inset` shorthand               | ✅          | ✅        | ✅          | ✅        | ✅            |
| CSS `gap` in flexbox                | ✅          | ✅        | ✅          | ✅        | ✅            |
| CSS Custom Properties               | ✅          | ✅        | ✅          | ✅        | ✅            |
| MutationObserver                     | ✅          | ✅        | ✅          | ✅        | ✅            |
| `history.pushState` monkey-patching | ✅          | ✅        | ✅          | ✅        | ✅            |
| ES6+ (arrow fns, async/await, etc.) | ✅          | ✅        | ✅          | ✅        | ✅            |
| CSS `scrollbar-width: thin`         | ⚠️ 121+     | ⚠️ 121+   | ⚠️ 121+     | ⚠️ 107+   | ⚠️ 6.5+       |

**Minimum browser requirement:** Chrome/Edge 105+ (due to `:has()` CSS selector used in content selectors).  
All listed Chromium-based browsers at their indicated minimum versions are fully compatible.

---

## 2. Issues Found

### 🔴 CRITICAL Issues

#### CRITICAL-1: Message type mismatch — badge count never updates
- **Files:** `content/blocker.js` (line 963–966) ↔ `background.js` (line 87)
- **Problem:** The content script sends messages with `type: "SHORTBLOCK_COUNT"`, but the background service worker's `onMessage` handler matches on `type: "updateBadge"`. The badge count from the content script is **silently dropped** and the extension badge will **never** display blocked counts.
- **Content script sends:**
  ```js
  chrome.runtime.sendMessage({ type: "SHORTBLOCK_COUNT", count: blockedCount });
  ```
- **Background expects:**
  ```js
  case "updateBadge": { ... }
  ```
- **Fix:** Change `content/blocker.js` line 964 from `type: "SHORTBLOCK_COUNT"` to `type: "updateBadge"`, or change `background.js` line 87 to match `"SHORTBLOCK_COUNT"`.

#### CRITICAL-2: Message type mismatch — popup-to-background relay broken
- **Files:** `popup/popup.js` (lines 55, 72) ↔ `background.js` (line 110)
- **Problem:** The popup sends `type: "PLATFORM_TOGGLE"` and `type: "ALL_PLATFORMS_TOGGLE"`, but the background expects `type: "settingsChanged"`. The background's `notifyContentScripts()` relay to content scripts will **never fire** via this code path.
- **Impact:** Partially mitigated because the popup writes directly to `chrome.storage.sync` (lines 48, 69), and the content script watches `chrome.storage.onChanged` (line 907). Settings toggling **does still work** through the storage event path. However, the background's relay logic and the `getSettings` message handler (line 96) are effectively dead code.
- **Fix:** Change `popup/popup.js` line 55 from `type: "PLATFORM_TOGGLE"` to `type: "settingsChanged"`, or update background.js to handle both message types. Also handle `"ALL_PLATFORMS_TOGGLE"`.

#### CRITICAL-3: Storage count persistence never incremented
- **Files:** `content/blocker.js`, `background.js`
- **Problem:** The `blocked_count_total` and per-platform `blocked_count_<platform>` values are initialized to `0` in `background.js` (line 33–36) and read in `popup/popup.js`, but **no code ever increments them** in `chrome.storage.sync`. The content script tracks `blockedCount` in a local variable (line 703) but never persists it to storage. The popup will always show "0 blocked" for every platform and "0" total.
- **Fix:** Add storage persistence in `content/blocker.js` — after incrementing `blockedCount`, also update `chrome.storage.sync` with the new count for the current platform and the total.

---

### 🟡 WARNING Issues

#### WARN-1: `scrollbar-width: thin` limited support
- **File:** `popup/popup.css` (line 133)
- **Problem:** `scrollbar-width: thin` is only supported in Chrome/Edge 121+ (Jan 2024). On older Chromium versions (105–120), this property is ignored. The scrollbar will use its default width.
- **Impact:** Minor cosmetic only — the fallback `::-webkit-scrollbar` rules (lines 137–148) provide styling for all Chromium browsers regardless.
- **Fix:** None required; progressive enhancement is correctly implemented with both standard and webkit-prefixed scrollbar styling.

#### WARN-2: No error handling in popup storage calls
- **File:** `popup/popup.js` (line 26, 48, 69)
- **Problem:** `chrome.storage.sync.get()` and `chrome.storage.sync.set()` calls in the popup lack `chrome.runtime.lastError` checks. If storage is unavailable (e.g., sync storage quota exceeded), errors will be silently swallowed.
- **Impact:** Low — storage failures in popup context are rare, and the popup is short-lived.
- **Fix:** Add `chrome.runtime.lastError` checks in storage callbacks, or use Promise-based API.

#### WARN-3: Popup script relies on DOM element ordering
- **File:** `popup/popup.js` (lines 78–89)
- **Problem:** Event listeners for toggles and buttons are registered at script execution time (not in a `DOMContentLoaded` callback). This works because the `<script>` tag is at the bottom of `popup.html`, but it creates an implicit dependency on script placement.
- **Impact:** Low — the current HTML structure is correct, but moving the `<script>` tag to `<head>` would break functionality silently.
- **Fix:** Move toggle/button wiring into the existing `DOMContentLoaded` handler (line 116).

#### WARN-4: `history.pushState`/`replaceState` monkey-patching may conflict
- **File:** `content/blocker.js` (lines 937–948)
- **Problem:** Overriding `history.pushState` and `history.replaceState` can conflict with other extensions or the page's own code that does the same. If another extension also monkey-patches these methods, only one callback will fire.
- **Impact:** Medium on pages with heavy SPA routing or other extensions. URL blocking may occasionally miss navigations.
- **Fix:** Consider using the `navigation` API (Chrome 102+) as a more robust alternative, or at minimum, the wrapping is done correctly with `apply()`.

#### WARN-5: TikTok `blockEntireSite: true` flag is defined but never used
- **File:** `content/blocker.js` (line 245)
- **Problem:** The TikTok config includes `blockEntireSite: true`, but the blocking engine never checks this flag. The property has no effect.
- **Impact:** TikTok blocking still works through selectors and URL pattern matching (pattern is `/`), but the intent of fully blocking TikTok may not be reliably achieved since individual selectors could miss dynamically loaded content.
- **Fix:** Add logic in `blockElements()` or `init()` to check `config.blockEntireSite` and inject the overlay for the entire site.

---

### 🔵 INFO Issues

#### INFO-1: `getSettings` message handler is dead code
- **File:** `background.js` (lines 96–107)
- **Problem:** The background script handles `type: "getSettings"` messages, but no code ever sends this message type. The popup reads settings directly from `chrome.storage.sync`.
- **Impact:** None — dead code, no functional impact.

#### INFO-2: Background `notifyContentScripts` sends unhandled message type
- **File:** `background.js` (line 174)
- **Problem:** `notifyContentScripts()` sends `type: "settingsUpdated"` to content scripts, but `content/blocker.js` has no `chrome.runtime.onMessage` listener. The content script relies solely on `chrome.storage.onChanged`.
- **Impact:** None — settings propagation works through storage change events. The message is silently dropped by the content script.

#### INFO-3: Numeric separator syntax (`1_000`)
- **Files:** `background.js` (lines 63–64), `popup/popup.js` (lines 41–42)
- **Problem:** Uses numeric separator syntax (`1_000_000`, `1_000`). This is ES2021 and supported in all Chromium 75+.
- **Impact:** None — safe to use in all target browsers.

#### INFO-4: Bare `catch {}` blocks (no error parameter)
- **Files:** `background.js` (lines 74, 158), `content/blocker.js` (lines 892, 921, 967)
- **Problem:** Uses bare `catch {}` without binding the error. This is ES2019 optional catch binding, supported in Chrome 66+.
- **Impact:** None — fully supported. Intentionally used for expected failures.

#### INFO-5: Content script loads entire PLATFORM_CONFIGS object
- **File:** `content/blocker.js` (lines 23–677)
- **Problem:** The content script loads configuration for all 10 platforms (~650 lines), but only uses one platform per page.
- **Impact:** Negligible — the object is small in memory (~15–20 KB parsed), and it's defined once per page load.

---

## 3. Performance Analysis

### MutationObserver Configuration
- **Config:** `{ childList: true, subtree: true }` on `document.body`
- **Assessment:** ✅ Correct. Does NOT observe `attributes` or `characterData`, minimizing callback frequency.
- **Debounce:** 200ms — appropriate for DOM-heavy SPAs. Prevents rapid successive scans.

### Selector Complexity per Platform

| Platform   | Total Selectors | `:has()` Selectors | Estimated Scan Cost |
|------------|:---------------:|:------------------:|:-------------------:|
| YouTube    | ~65             | ~14                | High                |
| Facebook   | ~58             | ~5                 | High                |
| LinkedIn   | ~60             | ~5                 | High                |
| Twitch     | ~49             | 0                  | Medium              |
| Snapchat   | ~44             | 0                  | Medium              |
| Pinterest  | ~41             | ~5                 | Medium              |
| TikTok     | ~33             | 0                  | Medium              |
| Reddit     | ~33             | ~3                 | Medium              |
| Twitter    | ~32             | ~5                 | Medium              |
| Instagram  | ~23             | ~3                 | Low                 |

**Note:** Only one platform's selectors run at a time (based on hostname detection).

### `:has()` Selector Performance
- `:has()` forces upward DOM traversal and is **significantly slower** than descendant selectors.
- YouTube uses 14 `:has()` selectors — the highest. On pages with large DOMs (YouTube home feed can have 500+ nodes), this could cause noticeable jank during rapid scrolling.
- **Recommendation:** Where possible, replace `:has()` with direct parent selectors or use the presence of `[is-shorts]` attributes directly.

### Memory Impact
- **Estimated overhead per tab:** ~50–100 KB (PLATFORM_CONFIGS object + MutationObserver + hidden element tracking)
- **No memory leaks detected:** No growing arrays, event listeners are bounded, and the IIFE scope prevents global pollution.
- **Badge count variable:** Simple integer, negligible impact.

### Debounce Timing Assessment
- **200ms** is appropriate for most platforms.
- For YouTube's infinite scroll (which can trigger 10+ mutations in <100ms), this prevents redundant scans.
- Could be reduced to 150ms for snappier blocking on fast connections, but 200ms is a safe default.

---

## 4. Edge Case Analysis

| Scenario                              | Handling                          | Status |
|---------------------------------------|-----------------------------------|:------:|
| Storage API fails                     | try/catch with sensible defaults  | ✅     |
| Incognito tabs                        | Works if user enables extension   | ✅     |
| Content script before DOM ready       | Checks `document.body`, falls back to `DOMContentLoaded` | ✅ |
| Service worker terminated mid-op      | All listeners registered at top-level scope; re-registered on wake | ✅ |
| Invalid CSS selector in config        | try/catch in `blockElements()` (line 732) | ✅ |
| Tab closed during message send        | try/catch in `updateBadge()` and `notifyContentScripts()` | ✅ |
| Extension context invalidated         | try/catch in `reportBadgeCount()` and `isPlatformEnabled()` | ✅ |
| Multiple content script injections    | IIFE prevents global namespace collision | ✅ |
| SPA navigation (pushState/popstate)   | Intercepted with monkey-patching  | ✅     |

---

## 5. Summary of Required Fixes

### Must Fix (CRITICAL — extension features broken)

| # | Issue | File | Lines | Fix |
|---|-------|------|-------|-----|
| 1 | Badge count message type mismatch | `content/blocker.js` | 964 | Change `"SHORTBLOCK_COUNT"` → `"updateBadge"` |
| 2 | Popup→background message type mismatch | `popup/popup.js` | 55, 72 | Change `"PLATFORM_TOGGLE"` → `"settingsChanged"` and handle `"ALL_PLATFORMS_TOGGLE"` in background |
| 3 | Blocked counts never persisted to storage | `content/blocker.js` | 739–742 | Add `chrome.storage.sync` writes to increment `blocked_count_<platform>` and `blocked_count_total` |

### Should Fix (WARNING — degraded experience)

| # | Issue | File | Lines | Fix |
|---|-------|------|-------|-----|
| 4 | No error handling in popup storage | `popup/popup.js` | 26, 48, 69 | Add `chrome.runtime.lastError` checks |
| 5 | `blockEntireSite` flag ignored | `content/blocker.js` | 245 | Implement site-wide overlay when flag is true |
| 6 | DOM wiring outside DOMContentLoaded | `popup/popup.js` | 78–89 | Move into DOMContentLoaded callback |

---

## 6. Conclusion

The extension's **MV3 manifest structure, permissions, and core architecture are fully compatible** with all major Chromium-based browsers (Chrome, Edge, Brave, Opera, Vivaldi) at version 105+. No browser-specific API gaps or CSP violations were found.

However, **three critical message-type mismatches** between the content script, popup, and background service worker render the badge count feature and storage persistence completely non-functional. These must be fixed before release.

The CSS and DOM handling are robust, with proper progressive enhancement for scrollbar styling and comprehensive error handling for extension lifecycle edge cases.
