/**
 * test-hardening-regressions.js — Focused coverage for recent hardening fixes
 */

const fs = require("fs");
const path = require("path");
const { describe, it, assert } = require("./test-helpers");

const blockerSource = fs.readFileSync(
  path.join(__dirname, "..", "content", "blocker.js"),
  "utf8"
);
const backgroundSource = fs.readFileSync(
  path.join(__dirname, "..", "background.js"),
  "utf8"
);
const popupSource = fs.readFileSync(
  path.join(__dirname, "..", "popup", "popup.js"),
  "utf8"
);
const youtubeReferenceSource = fs.readFileSync(
  path.join(__dirname, "..", "content", "platforms", "youtube.js"),
  "utf8"
);

describe("Hardening — selector overblocking", () => {
  it("keeps form controls excluded from blocking selectors", () => {
    assert.match(
      blockerSource,
      /el\.matches\("input,\s*textarea,\s*select,\s*option,\s*button"\)/,
      "Missing form-control guard in blockElements"
    );
  });

  it("keeps top-level app chrome excluded", () => {
    assert.match(
      blockerSource,
      /el\.matches\("header,\s*nav,\s*\[role='banner'\]"\)/,
      "Missing header/nav guard in blockElements"
    );
    assert.match(
      blockerSource,
      /el\.matches\("\[role='navigation'\]"\)\s*&&\s*cat\s*!==\s*"navLinks"/,
      "Missing role=navigation category guard in blockElements"
    );
  });

  it("keeps search surfaces excluded", () => {
    assert.match(
      blockerSource,
      /criticalSearchSelector\s*=\s*"input\[type='search'\],\[role='searchbox'\],\[role='search'\],input\[placeholder\*='search' i\],input\[aria-label\*='search' i\]"/,
      "Missing critical search selector guard definition"
    );
    assert.match(
      blockerSource,
      /el\.querySelector\s*&&\s*el\.querySelector\(criticalSearchSelector\)/,
      "Missing descendant search guard in blockElements"
    );
  });

  it("builds overlay content without innerHTML interpolation", () => {
    assert.notOk(
      /overlay\.innerHTML\s*=/.test(blockerSource),
      "Overlay should be built with DOM nodes, not innerHTML interpolation"
    );
    assert.match(
      blockerSource,
      /platformName\.textContent\s*=\s*config\.name/,
      "Overlay platform name should use textContent"
    );
  });
});

describe("Hardening — runtime message/storage stability", () => {
  it("keeps content-script storage reads/writes defensive", () => {
    assert.match(
      blockerSource,
      /chrome\.storage\.sync\.get\(\{\s*\[storageKey\]:\s*true\s*\},\s*\(result\)\s*=>\s*\{\s*if\s*\(chrome\.runtime\.lastError\)/s,
      "isPlatformEnabled should guard storage read errors"
    );
    assert.match(
      blockerSource,
      /chrome\.storage\.sync\.get\(\['blocked_count_total',\s*countKey\],\s*\(data\)\s*=>\s*\{\s*if\s*\(chrome\.runtime\.lastError\)/s,
      "blocked count persistence should guard storage read errors"
    );
    assert.match(
      blockerSource,
      /chrome\.storage\.sync\.set\(\{[\s\S]*?\},\s*\(\)\s*=>\s*\{\s*if\s*\(chrome\.runtime\.lastError\)/s,
      "blockElements should guard count writes"
    );
  });

  it("keeps content-script badge messaging resilient to context invalidation", () => {
    assert.match(
      blockerSource,
      /function reportBadgeCount\(\)\s*\{\s*try\s*\{/s,
      "reportBadgeCount should be wrapped in try/catch"
    );
    assert.match(
      blockerSource,
      /chrome\.runtime\.sendMessage\([\s\S]*?\(\)\s*=>\s*\{\s*if\s*\(chrome\.runtime\.lastError\)/s,
      "reportBadgeCount should guard sendMessage callback errors"
    );
  });

  it("keeps popup runtime/storage calls defensive", () => {
    assert.match(
      popupSource,
      /chrome\.storage\.sync\.get\([\s\S]*?if\s*\(chrome\.runtime\.lastError\)/s,
      "popup loadSettings should guard storage read errors"
    );
    assert.match(
      popupSource,
      /chrome\.storage\.sync\.set\([\s\S]*?if\s*\(chrome\.runtime\.lastError\)/s,
      "popup save/set calls should guard storage write errors"
    );
    assert.match(
      popupSource,
      /chrome\.runtime\.sendMessage\([\s\S]*?if\s*\(chrome\.runtime\.lastError\)/s,
      "popup notifyBackground should guard sendMessage errors"
    );
  });

  it("keeps background handlers defensive", () => {
    assert.match(
      backgroundSource,
      /chrome\.storage\.sync\.get\([\s\S]*?if\s*\(chrome\.runtime\.lastError\)/s,
      "background onInstalled should guard storage read errors"
    );
    assert.match(
      backgroundSource,
      /chrome\.storage\.sync\.set\([\s\S]*?if\s*\(chrome\.runtime\.lastError\)/s,
      "background onInstalled should guard storage write errors"
    );
    assert.match(
      backgroundSource,
      /if\s*\(!message\s*\|\|\s*!message\.type\)\s*return false;/,
      "background onMessage should ignore invalid messages"
    );
    assert.match(
      backgroundSource,
      /async function updateBadge\([\s\S]*?try\s*\{/s,
      "background updateBadge should be wrapped in try/catch"
    );
  });
});

describe("Hardening — focus mode contracts", () => {
  it("keeps focus mode storage keys stable", () => {
    assert.match(
      backgroundSource,
      /const FOCUS_MODE_ACTIVE_KEY = "focus_mode_active";/,
      "Missing stable focus_mode_active key"
    );
    assert.match(
      backgroundSource,
      /const FOCUS_MODE_UNTIL_KEY = "focus_mode_until";/,
      "Missing stable focus_mode_until key"
    );
    assert.match(
      backgroundSource,
      /const FOCUS_MODE_DURATION_KEY = "focus_mode_duration_minutes";/,
      "Missing stable focus_mode_duration_minutes key"
    );
  });

  it("keeps focus mode onMessage contracts", () => {
    assert.match(
      backgroundSource,
      /case "startFocusMode":\s*\{[\s\S]*?startFocusMode\(message\.minutes\)[\s\S]*?\.then\(sendResponse\)[\s\S]*?return true;/,
      "startFocusMode message contract should remain async with sendResponse + return true"
    );
    assert.match(
      backgroundSource,
      /case "getFocusModeState":\s*\{[\s\S]*?getNormalizedFocusModeState\(\)[\s\S]*?sendResponse\(\{\s*success:\s*true,\s*\.\.\.state\s*\}\)[\s\S]*?return true;/,
      "getFocusModeState contract should return normalized success payload asynchronously"
    );
    assert.match(
      backgroundSource,
      /case "settingsChanged":\s*\{[\s\S]*?handleSettingsChanged\(message\.platform,\s*message\.enabled\)[\s\S]*?\.then\(sendResponse\)[\s\S]*?return true;/,
      "settingsChanged message contract should remain async with sendResponse + return true"
    );
  });

  it("keeps settingsChanged lock behavior while focus mode is active", () => {
    assert.match(
      backgroundSource,
      /if\s*\(enabled\s*===\s*false\)\s*\{[\s\S]*?if\s*\(focusState\.active\)\s*\{[\s\S]*?storageSet\(\{\s*\[platformKey\(platform\)\]\s*:\s*true\s*\}\);[\s\S]*?return\s*\{\s*success:\s*false,\s*locked:\s*true,\s*\.\.\.focusState\s*\};/,
      "settingsChanged should lock platform toggles when focus mode is active"
    );
  });
});

describe("Hardening — popup focus lock UI", () => {
  it("keeps lock-state UI disablement behavior", () => {
    assert.match(
      popupSource,
      /function applyFocusModeLockUI\(\)\s*\{[\s\S]*?const locked = isFocusModeLocked\(\);/,
      "popup should compute lock state from isFocusModeLocked"
    );
    assert.match(
      popupSource,
      /PLATFORMS\.forEach\(\(p\)\s*=>\s*\{[\s\S]*?if\s*\(toggle\)\s*toggle\.disabled\s*=\s*locked;/,
      "platform toggles should be disabled while focus mode is active"
    );
    assert.match(
      popupSource,
      /if\s*\(blockAllBtn\)\s*blockAllBtn\.disabled\s*=\s*locked;/,
      "block-all button should be disabled while locked"
    );
    assert.match(
      popupSource,
      /if\s*\(unblockAllBtn\)\s*unblockAllBtn\.disabled\s*=\s*locked;/,
      "unblock-all button should be disabled while locked"
    );
    assert.match(
      popupSource,
      /if\s*\(focusMinutesInput\)\s*focusMinutesInput\.disabled\s*=\s*locked;/,
      "focus minutes input should be disabled while locked"
    );
    assert.match(
      popupSource,
      /focusStartButton\.disabled\s*=\s*locked;[\s\S]*?focusStartButton\.textContent\s*=\s*locked\s*\?\s*"Active"\s*:\s*"Start";/,
      "focus start button should reflect lock state"
    );
  });

  it("keeps lock guardrails for disable actions", () => {
    assert.match(
      popupSource,
      /async function savePlatform\(platform,\s*enabled\)\s*\{[\s\S]*?if\s*\(enabled\s*===\s*false\s*&&\s*isFocusModeLocked\(\)\)\s*\{[\s\S]*?toggle\.checked\s*=\s*true;[\s\S]*?showLockMessage\(\);[\s\S]*?return;/,
      "savePlatform should reject disable while focus lock is active"
    );
    assert.match(
      popupSource,
      /async function setAll\(enabled\)\s*\{[\s\S]*?if\s*\(enabled\s*===\s*false\s*&&\s*isFocusModeLocked\(\)\)\s*\{[\s\S]*?showLockMessage\(\);[\s\S]*?return;/,
      "setAll should reject unblock-all while focus lock is active"
    );
  });

  it("keeps popup/background focus message handshake", () => {
    assert.match(
      popupSource,
      /sendMessage\(\{\s*type:\s*"getFocusModeState"\s*\}\)/,
      "popup should request focus mode state from background"
    );
    assert.match(
      popupSource,
      /sendMessage\(\{\s*type:\s*"startFocusMode",\s*minutes\s*\}\)/,
      "popup should start focus mode via background message contract"
    );
    assert.match(
      popupSource,
      /sendMessage\(\{\s*type:\s*"settingsChanged",\s*platform:\s*p,\s*enabled\s*\}\)/,
      "popup should broadcast settingsChanged per platform in setAll"
    );
  });
});

describe("Hardening — blocked count persistence queue", () => {
  it("serializes queue flushes with an in-flight guard", () => {
    assert.match(
      blockerSource,
      /let pendingBlockedTotalIncrement = 0;[\s\S]*let pendingBlockedPlatformIncrements = Object\.create\(null\);[\s\S]*let blockedCountPersistInFlight = false;/,
      "blocked count persistence should keep explicit pending queue state"
    );
    assert.match(
      blockerSource,
      /function flushBlockedCountPersistence\(\)\s*\{\s*if\s*\(blockedCountPersistInFlight\s*\|\|\s*pendingBlockedTotalIncrement\s*<=\s*0\)\s*return;/,
      "flushBlockedCountPersistence should bail while a flush is in-flight"
    );
    assert.match(
      blockerSource,
      /blockedCountPersistInFlight = true;[\s\S]*chrome\.storage\.sync\.get\(\['blocked_count_total', countKey\]/,
      "flush should mark in-flight before storage read starts"
    );
  });

  it("retains queued increments and retries on storage read/write failure", () => {
    assert.match(
      blockerSource,
      /if\s*\(chrome\.runtime\.lastError\)\s*\{[\s\S]*?blockedCountPersistInFlight = false;[\s\S]*?scheduleBlockedCountPersistRetry\(\);[\s\S]*?return;/,
      "queue should keep pending increments and retry when storage operations fail"
    );
    assert.match(
      blockerSource,
      /const queuedForKey = pendingBlockedPlatformIncrements\[countKey\] \|\| 0;[\s\S]*?const remainingForKey = queuedForKey - increment;/,
      "queue should apply only the persisted increment after successful storage"
    );
    assert.match(
      blockerSource,
      /pendingBlockedTotalIncrement = Math\.max\(0,\s*pendingBlockedTotalIncrement - increment\);[\s\S]*?flushBlockedCountPersistence\(\);/,
      "queue should decrement pending totals only after successful persistence and continue draining"
    );
  });
});

describe("Hardening — popup approval order", () => {
  it("avoids writing platform settings before background approval", () => {
    const savePlatformStart = popupSource.indexOf("async function savePlatform(platform, enabled)");
    const setAllStart = popupSource.indexOf("async function setAll(enabled)");
    const savePlatformSource = popupSource.slice(savePlatformStart, setAllStart);

    const messageIdx = savePlatformSource.indexOf("const response = await sendMessage");
    const lockGuardIdx = savePlatformSource.indexOf("if (response?.locked)");
    const lockReturnIdx = savePlatformSource.indexOf("return;", lockGuardIdx);
    const writeIdx = savePlatformSource.indexOf("chrome.storage.sync.set");

    assert.ok(messageIdx !== -1, "savePlatform should await background response");
    assert.ok(writeIdx !== -1, "savePlatform should persist storage only in success path");
    assert.ok(messageIdx < writeIdx, "storage write must occur after background response");
    assert.ok(lockGuardIdx !== -1 && lockReturnIdx !== -1 && lockReturnIdx < writeIdx, "locked response should exit before any storage write");
  });
});

describe("Hardening — popup minute validation", () => {
  it("keeps range checks consistent between normalize and start actions", () => {
    assert.match(
      popupSource,
      /function normalizeFocusMinutes\(value\)\s*\{[\s\S]*?if\s*\(!Number\.isInteger\(minutes\)\s*\|\|\s*minutes\s*<\s*1\s*\|\|\s*minutes\s*>\s*180\)/,
      "normalizeFocusMinutes should enforce integer 1-180 range"
    );
    assert.match(
      popupSource,
      /async function startFocusMode\(\)\s*\{[\s\S]*?if\s*\(!Number\.isInteger\(minutes\)\s*\|\|\s*minutes\s*<\s*1\s*\|\|\s*minutes\s*>\s*180\)/,
      "startFocusMode should enforce the same integer 1-180 range"
    );
  });
});

describe("Hardening — SPA hook idempotence", () => {
  it("keeps single-install guard for SPA navigation hooks", () => {
    assert.match(
      blockerSource,
      /let spaNavigationHookInstalled = false;/,
      "SPA hook should track installation state"
    );
    assert.match(
      blockerSource,
      /if\s*\(spaNavigationHookInstalled\)\s*return;\s*spaNavigationHookInstalled = true;/,
      "hookSpaNavigation should only install wrappers once"
    );
  });
});

describe("Hardening — YouTube selector specificity", () => {
  it("keeps renderer selectors free from broad shorts :has(a[href*='/shorts/']) patterns", () => {
    const broadRendererPattern =
      /(ytd-rich-item-renderer|ytd-video-renderer|ytd-compact-video-renderer):has\(a\[href\*='\/shorts\/'\]\)/;

    assert.notOk(
      broadRendererPattern.test(blockerSource),
      "blocker.js should not use broad renderer :has(a[href*='/shorts/']) selectors"
    );
    assert.notOk(
      broadRendererPattern.test(youtubeReferenceSource),
      "content/platforms/youtube.js should mirror the fixed, narrow renderer selectors"
    );
  });

  it("keeps precise thumbnail-based renderer selectors", () => {
    assert.match(
      blockerSource,
      /ytd-rich-item-renderer:has\(a#thumbnail\[href\^='\/shorts\/'\]\)/,
      "Missing precise feed-item shorts selector"
    );
    assert.match(
      blockerSource,
      /ytd-video-renderer:has\(a#thumbnail\[href\^='\/shorts\/'\]\)/,
      "Missing precise search-result shorts selector"
    );
    assert.match(
      blockerSource,
      /ytd-compact-video-renderer:has\(a#thumbnail\[href\^='\/shorts\/'\]\)/,
      "Missing precise watch-next shorts selector"
    );

    assert.match(
      youtubeReferenceSource,
      /ytd-rich-item-renderer:has\(a#thumbnail\[href\^='\/shorts\/'\]\)/,
      "Reference YouTube config should keep precise feed-item shorts selector"
    );
    assert.match(
      youtubeReferenceSource,
      /ytd-video-renderer:has\(a#thumbnail\[href\^='\/shorts\/'\]\)/,
      "Reference YouTube config should keep precise search-result shorts selector"
    );
    assert.match(
      youtubeReferenceSource,
      /ytd-compact-video-renderer:has\(a#thumbnail\[href\^='\/shorts\/'\]\)/,
      "Reference YouTube config should keep precise watch-next shorts selector"
    );
  });
});

module.exports = { run: () => {} };
